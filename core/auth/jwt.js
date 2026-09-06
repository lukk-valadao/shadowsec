const { createJwtAuth } = require('../../src/core/auth/jwt');
const { createJwtMiddleware } = require('../../src/adapters/express/authMiddleware');

function createLegacyJwtAuth(options = {}) {
  const auth = createJwtAuth(options);
  return {
    ...auth,
    middleware: createJwtMiddleware(auth),
  };
}

module.exports = {
  createJwtAuth: createLegacyJwtAuth,
};
