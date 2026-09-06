function formatIssues(error) {
  return (error.errors || error.issues || []).map(issue => ({
    field: issue.path.join('.'),
    message: issue.message,
    code: issue.code,
  }));
}

function createValidator() {
  function parse(schema, payload) {
    return schema.parse(payload);
  }

  return { parse, formatIssues };
}

module.exports = { createValidator, formatIssues };
