const fs = require('fs');
const path = require('path');

const required = [
  'index.js',
  'README.md',
  'CHANGELOG.md',
  'core/auth/jwt.js',
  'core/validation/validator.js',
  'core/encryption/aes256gcm.js',
  'core/audit/auditLogger.js',
  'middleware/authMiddleware.js',
  'middleware/validationMiddleware.js',
  'validation/schemas.js',
  'encryption/sessionEncryption.js',
  'config/envValidation.js',
  'observability/index.js',
  'observability/eventBus.js',
  'observability/eventStore.js',
  'observability/serializers.js',
  'observability/redaction.js',
  'observability/severity.js',
  'observability/auditLogger.js',
  'audit/index.js',
  'adapters/express/index.js',
  'adapters/whatsapp/index.js',
  'runtime/promptguard/promptGuard.js',
  'integrations/express/index.js',
  'policies/default.json',
  'docs/architecture.md',
  // Canonical Phase 2.2 structure
  'src/index.js',
  'src/core/auth/jwt.js',
  'src/core/validation/validator.js',
  'src/core/encryption/aes256gcm.js',
  'src/core/audit/AuditLogger.js',
  'src/core/promptguard/PromptGuardEngine.js',
  'src/core/redaction/sanitizer.js',
  'src/core/anomaly/simpleScorer.js',
  'src/core/severity/severityRank.js',
  'src/core/policies/defaultPolicy.json',
  'src/contracts/storage/IEventStore.js',
  'src/contracts/events/IEventBus.js',
  'src/contracts/auth/ITokenService.js',
  'src/contracts/validation/IValidator.js',
  'src/contracts/promptguard/IPromptGuard.js',
  'src/contracts/ratelimit/IRateLimiter.js',
  'src/contracts/adapters/IHttpAdapter.js',
  'src/adapters/express/expressSecurity.js',
  'src/adapters/express/authMiddleware.js',
  'src/adapters/express/validationMiddleware.js',
  'src/adapters/storage/postgres/PostgresEventStore.js',
  'src/adapters/whatsapp/whatsappGuard.js',
  'src/adapters/frontend/frontendHooks.js',
  'src/runtime/bootstrap/createShadowSec.js',
  'src/runtime/config/envValidation.js',
  'src/runtime/events/EventBus.js',
  'src/runtime/events/serializers.js',
  'src/runtime/storage/MemoryEventStore.js',
  'src/runtime/ratelimit/MemoryRateLimit.js',
  'src/runtime/observability/ShadowSecAuditLogger.js',
  'legacy/barberSchemas.js',
  'legacy/sessionEncryptionLegacy.js',
  'scripts/architectureGuard.js',
];

const { checkArchitecture } = require('./architectureGuard');

const missing = required.filter(file => !fs.existsSync(path.join(__dirname, '..', file)));

if (missing.length > 0) {
  console.error('ShadowSec package check failed. Missing files:');
  for (const file of missing) console.error(`- ${file}`);
  process.exit(1);
}

const archResult = checkArchitecture(path.join(__dirname, '..'));

if (!archResult.ok) {
  console.error('ShadowSec Architecture Boundary Guard failed. Violations found:');
  for (const v of archResult.violations) {
    console.error(`\n${v.message}`);
  }
  process.exit(1);
}

console.log('ShadowSec package check passed.');
console.log(`ShadowSec Architecture Boundary Guard passed (${archResult.totalFilesScanned} files verified).`);
