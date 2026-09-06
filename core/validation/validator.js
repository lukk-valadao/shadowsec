const { createValidator, formatIssues } = require('../../src/core/validation/validator');
const { createValidationMiddleware } = require('../../src/adapters/express/validationMiddleware');

function createLegacyValidator() {
  const validator = createValidator();
  const middleware = createValidationMiddleware(validator);
  return {
    ...validator,
    body: middleware.body,
    query: middleware.query,
    params: middleware.params,
  };
}

module.exports = {
  createValidator: createLegacyValidator,
  formatIssues,
};
