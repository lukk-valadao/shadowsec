const { createValidator, formatIssues } = require('../../core/validation/validator');

const defaultValidator = createValidator();

function createValidationMiddleware(validator = defaultValidator) {
  function body(schema) {
    return (req, res, next) => {
      try {
        req.validatedBody = validator.parse(schema, req.body);
        req.body = req.validatedBody;
        return next();
      } catch (error) {
        return res.status(400).json({
          error: 'Invalid request body',
          code: 'INVALID_BODY',
          details: validator.formatIssues ? validator.formatIssues(error) : formatIssues(error),
        });
      }
    };
  }

  function query(schema) {
    return (req, res, next) => {
      try {
        req.validatedQuery = validator.parse(schema, req.query);
        req.query = req.validatedQuery;
        return next();
      } catch (error) {
        return res.status(400).json({
          error: 'Invalid query parameters',
          code: 'INVALID_QUERY',
          details: validator.formatIssues ? validator.formatIssues(error) : formatIssues(error),
        });
      }
    };
  }

  function params(schema) {
    return (req, res, next) => {
      try {
        req.validatedParams = validator.parse(schema, req.params);
        req.params = req.validatedParams;
        return next();
      } catch (error) {
        return res.status(400).json({
          error: 'Invalid URL parameters',
          code: 'INVALID_PARAMS',
          details: validator.formatIssues ? validator.formatIssues(error) : formatIssues(error),
        });
      }
    };
  }

  return { body, query, params };
}

const defaultMiddleware = createValidationMiddleware(defaultValidator);

const validateQuery = schema => defaultMiddleware.query(schema);
const validateBody = schema => defaultMiddleware.body(schema);
const validateParams = schema => defaultMiddleware.params(schema);

module.exports = {
  createValidationMiddleware,
  validateQuery,
  validateBody,
  validateParams,
  body: defaultMiddleware.body,
  query: defaultMiddleware.query,
  params: defaultMiddleware.params,
  formatZodErrors: defaultValidator.formatIssues,
};
