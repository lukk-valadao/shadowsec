const { createJwtAuth } = require('../../core/auth/jwt');

function resolveSecret(secret = process.env.JWT_SECRET) {
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is required');
  }

  return secret;
}

function createJwtMiddleware(jwtAuth) {
  return function middleware(req, res, next) {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

    if (!token) {
      return res.status(401).json({ error: 'No token provided', code: 'NO_TOKEN' });
    }

    try {
      req.user = jwtAuth.verify(token);
      return next();
    } catch (error) {
      const code = error.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN';
      return res.status(403).json({ error: 'Invalid or expired token', code });
    }
  };
}

function createAuthMiddleware(options = {}) {
  const secret = resolveSecret(options.secret);
  const expiresIn = options.expiresIn || '8h';
  const maxRefreshAgeDays = options.maxRefreshAgeDays || 30;

  const jwtAuth = createJwtAuth({ secret, expiresIn, jwt: options.jwt });

  const verifyToken = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({
        error: 'No token provided',
        code: 'NO_TOKEN',
      });
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        error: 'Invalid token format. Use: Authorization: Bearer <token>',
        code: 'INVALID_FORMAT',
      });
    }

    try {
      const decoded = jwtAuth.verify(token);
      req.user = decoded;
      return next();
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        return res.status(403).json({
          error: 'Token expired',
          code: 'TOKEN_EXPIRED',
          expiredAt: error.expiredAt,
        });
      }

      if (error.name === 'JsonWebTokenError') {
        return res.status(403).json({
          error: 'Invalid token',
          code: 'INVALID_TOKEN',
        });
      }

      return res.status(403).json({
        error: 'Token verification failed',
        code: 'VERIFICATION_FAILED',
      });
    }
  };

  const refreshToken = (req, res) => {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ error: 'Token required' });
    }

    try {
      const decoded = jwtAuth.verify(token, { ignoreExpiration: true });
      const issuedAt = decoded.iat;
      const daysSinceIssue = (Date.now() / 1000 - issuedAt) / (24 * 60 * 60);

      if (daysSinceIssue > maxRefreshAgeDays) {
        return res.status(403).json({
          error: 'Token is too old to refresh',
          code: 'TOKEN_TOO_OLD',
        });
      }

      const newToken = jwtAuth.sign(
        { username: decoded.username, role: decoded.role },
        { expiresIn }
      );

      return res.json({ token: newToken });
    } catch (error) {
      return res.status(403).json({
        error: 'Invalid token',
        code: 'INVALID_TOKEN',
      });
    }
  };

  return { verifyToken, refreshToken, jwtAuth };
}

module.exports = {
  createAuthMiddleware,
  createJwtMiddleware,
  verifyToken(req, res, next) {
    return createAuthMiddleware().verifyToken(req, res, next);
  },
  refreshToken(req, res) {
    return createAuthMiddleware().refreshToken(req, res);
  },
};
