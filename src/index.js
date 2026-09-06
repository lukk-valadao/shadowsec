// Canonical public entrypoint for ShadowSec
const { createShadowSec } = require('./runtime/bootstrap/createShadowSec');
const { createJwtAuth } = require('./core/auth/jwt');
const { createValidator, formatIssues } = require('./core/validation/validator');
const { Aes256Gcm } = require('./core/encryption/aes256gcm');
const { AuditLogger } = require('./core/audit/AuditLogger');
const { PromptGuard } = require('./runtime/promptguard/PromptGuard');
const { PromptGuardEngine } = require('./core/promptguard/PromptGuardEngine');
const { createExpressSecurity } = require('./adapters/express/expressSecurity');
const { SessionEncryption } = require('../legacy/sessionEncryptionLegacy');

const core = require('./core');
const contracts = require('./contracts');
const adapters = require('./adapters');
const runtime = require('./runtime');

module.exports = {
  // Primary canonical API
  createShadowSec,
  createJwtAuth,
  createValidator,
  formatIssues,
  Aes256Gcm,
  AuditLogger,
  PromptGuard,
  PromptGuardEngine,
  createExpressSecurity,
  SessionEncryption,

  // Architecture layers
  core,
  contracts,
  adapters,
  runtime,
};
