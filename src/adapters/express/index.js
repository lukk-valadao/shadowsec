const { createExpressSecurity } = require('./expressSecurity');
const authMiddleware = require('./authMiddleware');
const validationMiddleware = require('./validationMiddleware');

module.exports = {
  createExpressSecurity,
  ...authMiddleware,
  ...validationMiddleware,
  auth: authMiddleware,
  validation: validationMiddleware,
};
