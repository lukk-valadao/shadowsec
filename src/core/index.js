const { createJwtAuth } = require('./auth/jwt');
const { createValidator, formatIssues } = require('./validation/validator');
const { Aes256Gcm } = require('./encryption/aes256gcm');
const { AuditLogger } = require('./audit/AuditLogger');
const { PromptGuard, PromptGuardEngine } = require('./promptguard/PromptGuardEngine');
const { sanitize, sensitiveKeyPattern } = require('./redaction/sanitizer');
const { severityRank, normalizeSeverity, highestSeverity } = require('./severity/severityRank');
const { scoreRequest } = require('./anomaly/simpleScorer');
const policies = require('./policies');

module.exports = {
  createJwtAuth,
  createValidator,
  formatIssues,
  Aes256Gcm,
  AuditLogger,
  PromptGuard,
  PromptGuardEngine,
  sanitize,
  sensitiveKeyPattern,
  severityRank,
  normalizeSeverity,
  highestSeverity,
  scoreRequest,
  policies,
};
