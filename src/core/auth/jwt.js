function loadJwt(customJwt) {
  if (customJwt) return customJwt;
  try {
    return require('jsonwebtoken');
  } catch (error) {
    throw new Error('ShadowSec JWT auth requires peer dependency "jsonwebtoken".');
  }
}

function createJwtAuth(options = {}) {
  const secret = options.secret || process.env.JWT_SECRET;
  const expiresIn = options.expiresIn || '8h';

  if (!secret || secret.length < 32) {
    throw new Error('ShadowSec JWT auth requires a JWT secret with at least 32 characters.');
  }

  const jwt = loadJwt(options.jwt);

  function sign(payload, signOptions = {}) {
    return jwt.sign(payload, secret, { expiresIn, ...signOptions });
  }

  function verify(token, verifyOptions = {}) {
    return jwt.verify(token, secret, verifyOptions);
  }

  return { sign, verify };
}

module.exports = { createJwtAuth };
