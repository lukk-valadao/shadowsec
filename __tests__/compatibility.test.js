const test = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = 'test-secret-with-at-least-32-characters';
process.env.SESSION_ENCRYPTION_KEY = 'a'.repeat(64);

test('Root entrypoint exposes full backward-compatible public API', () => {
  const root = require('..');

  assert.equal(typeof root.createShadowSec, 'function');
  assert.equal(typeof root.createJwtAuth, 'function');
  assert.equal(typeof root.createValidator, 'function');
  assert.equal(typeof root.Aes256Gcm, 'function');
  assert.equal(typeof root.SessionEncryption, 'function');
  assert.equal(typeof root.AuditLogger, 'function');
  assert.equal(typeof root.PromptGuard, 'function');
  assert.equal(typeof root.createExpressSecurity, 'function');
  assert.equal(typeof root.validation, 'object');
  assert.equal(typeof root.middleware, 'object');
  assert.equal(typeof root.runtime, 'object');
  assert.equal(typeof root.encryption, 'object');
  assert.equal(typeof root.observability, 'object');
  assert.equal(typeof root.audit, 'object');
  assert.equal(typeof root.adapters, 'object');
  assert.equal(typeof root.config, 'object');
  assert.equal(typeof root.policies, 'object');
});

test('Canonical src/ entrypoint exposes clean public API and architectural layers', () => {
  const src = require('../src');

  assert.equal(typeof src.createShadowSec, 'function');
  assert.equal(typeof src.createJwtAuth, 'function');
  assert.equal(typeof src.createValidator, 'function');
  assert.equal(typeof src.formatIssues, 'function');
  assert.equal(typeof src.Aes256Gcm, 'function');
  assert.equal(typeof src.AuditLogger, 'function');
  assert.equal(typeof src.PromptGuard, 'function');
  assert.equal(typeof src.PromptGuardEngine, 'function');
  assert.equal(typeof src.createExpressSecurity, 'function');
  assert.equal(typeof src.SessionEncryption, 'function');

  assert.equal(typeof src.core, 'object');
  assert.equal(typeof src.contracts, 'object');
  assert.equal(typeof src.adapters, 'object');
  assert.equal(typeof src.runtime, 'object');
});

test('All legacy import paths remain functional via backward-compatibility facades', () => {
  // Core legacy paths
  assert.equal(typeof require('../core/auth/jwt').createJwtAuth, 'function');
  assert.equal(typeof require('../core/validation/validator').createValidator, 'function');
  assert.equal(typeof require('../core/encryption/aes256gcm').Aes256Gcm, 'function');
  assert.equal(typeof require('../core/audit/auditLogger').AuditLogger, 'function');
  assert.equal(typeof require('../core/config/createShadowSec').createShadowSec, 'function');
  assert.equal(typeof require('../core').createJwtAuth, 'function');

  // Middleware legacy paths
  assert.equal(typeof require('../middleware/authMiddleware').createAuthMiddleware, 'function');
  assert.equal(typeof require('../middleware/validationMiddleware').validateBody, 'function');
  assert.equal(typeof require('../middleware').createAuthMiddleware, 'function');

  // Integrations & Adapters legacy paths
  assert.equal(typeof require('../integrations/express').createExpressSecurity, 'function');
  assert.equal(typeof require('../adapters/express').createExpressSecurity, 'function');
  assert.equal(typeof require('../adapters/whatsapp').createWhatsAppPromptGuard, 'function');
  assert.equal(typeof require('../adapters/frontend').createFrontendSecurityHooks, 'function');
  assert.equal(typeof require('../adapters').createExpressSecurity, 'function');

  // Observability legacy paths
  assert.equal(typeof require('../observability/eventBus').globalEventBus, 'object');
  assert.equal(typeof require('../observability/eventStore').MemoryEventStore, 'function');
  assert.equal(typeof require('../observability/eventStore').createPostgresEventStore, 'function');
  assert.equal(typeof require('../observability/serializers').serializeEvent, 'function');
  assert.equal(typeof require('../observability/redaction').sanitize, 'function');
  assert.equal(typeof require('../observability/severity').severityRank, 'object');
  assert.equal(typeof require('../observability/auditLogger').ShadowSecAuditLogger, 'function');
  assert.equal(typeof require('../observability').globalEventBus, 'object');

  // Runtime legacy paths
  assert.equal(typeof require('../runtime/promptguard/promptGuard').PromptGuard, 'function');
  assert.equal(typeof require('../runtime/ratelimit/memoryRateLimit').createMemoryRateLimit, 'function');
  assert.equal(typeof require('../runtime/anomaly/simpleScorer').scoreRequest, 'function');
  assert.equal(typeof require('../runtime').PromptGuard, 'function');

  // Encryption legacy paths
  assert.equal(typeof require('../encryption/sessionEncryption').SessionEncryption, 'function');
  assert.equal(typeof require('../encryption').SessionEncryption, 'function');

  // Config, Audit, Validation, Policies legacy paths
  assert.equal(typeof require('../config/envValidation').validateEnvironment, 'function');
  assert.equal(typeof require('../config').createShadowSec, 'function');
  assert.equal(typeof require('../audit').createIncidentLogger, 'function');
  assert.equal(typeof require('../validation').createValidator, 'function');
  assert.equal(typeof require('../validation/schemas'), 'object');
  assert.equal(typeof require('../policies').defaultPolicy, 'object');

  // Legacy quarantine
  assert.equal(typeof require('../legacy/barberSchemas'), 'object');
  assert.equal(typeof require('../legacy/sessionEncryptionLegacy').SessionEncryption, 'function');
  assert.equal(typeof require('../legacy').SessionEncryption, 'function');
});

test('All canonical src/ modules can be imported and executed directly', () => {
  // Core
  const { createJwtAuth } = require('../src/core/auth/jwt');
  const jwtAuth = createJwtAuth();
  const token = jwtAuth.sign({ user: 'canonical' });
  assert.equal(jwtAuth.verify(token).user, 'canonical');

  const { createValidator } = require('../src/core/validation/validator');
  const validator = createValidator();
  assert.equal(typeof validator.parse, 'function');

  const { Aes256Gcm } = require('../src/core/encryption/aes256gcm');
  const cipher = new Aes256Gcm();
  const enc = cipher.encryptString('canonical-secret');
  assert.equal(cipher.decryptString(enc), 'canonical-secret');

  const { AuditLogger } = require('../src/core/audit/AuditLogger');
  const logger = new AuditLogger({ sink: { info() {}, warn() {} } });
  assert.equal(logger.event('test').type, 'test');

  const { PromptGuardEngine, PromptGuard } = require('../src/core/promptguard/PromptGuardEngine');
  const pg = new PromptGuardEngine();
  assert.equal(pg.isPromptInjection('hello safe world').isInjection, false);

  const { sanitize } = require('../src/core/redaction/sanitizer');
  assert.equal(sanitize({ password: 'secret' }).password, '[REDACTED]');

  const { scoreRequest } = require('../src/core/anomaly/simpleScorer');
  assert.equal(scoreRequest({ failedAuthCount: 10 }).suspicious, false);

  const { severityRank } = require('../src/core/severity/severityRank');
  assert.equal(severityRank.critical, 40);

  const { defaultPolicy } = require('../src/core/policies');
  assert.equal(defaultPolicy.mode, 'default');

  // Contracts
  const { IEventStore } = require('../src/contracts/storage/IEventStore');
  const { IEventBus } = require('../src/contracts/events/IEventBus');
  const { ISecurityEvent } = require('../src/contracts/events/ISecurityEvent');
  const { ITokenService } = require('../src/contracts/auth/ITokenService');
  const { IAuthProvider } = require('../src/contracts/auth/IAuthProvider');
  const { IValidator } = require('../src/contracts/validation/IValidator');
  const { IPromptGuard } = require('../src/contracts/promptguard/IPromptGuard');
  const { IRateLimiter } = require('../src/contracts/ratelimit/IRateLimiter');
  const { IHttpAdapter } = require('../src/contracts/adapters/IHttpAdapter');

  assert.equal(typeof IEventStore, 'function');
  assert.equal(typeof IEventBus, 'function');
  assert.equal(typeof ISecurityEvent, 'function');
  assert.equal(typeof ITokenService, 'function');
  assert.equal(typeof IAuthProvider, 'function');
  assert.equal(typeof IValidator, 'function');
  assert.equal(typeof IPromptGuard, 'function');
  assert.equal(typeof IRateLimiter, 'function');
  assert.equal(typeof IHttpAdapter, 'function');

  // Adapters
  const { createExpressSecurity } = require('../src/adapters/express/expressSecurity');
  const expSec = createExpressSecurity();
  assert.equal(typeof expSec.requestAudit, 'function');

  const { createPostgresEventStore } = require('../src/adapters/storage/postgres/PostgresEventStore');
  assert.equal(typeof createPostgresEventStore, 'function');

  const { createWhatsAppPromptGuard } = require('../src/adapters/whatsapp/whatsappGuard');
  assert.equal(typeof createWhatsAppPromptGuard, 'function');

  const { createFrontendSecurityHooks } = require('../src/adapters/frontend/frontendHooks');
  assert.equal(typeof createFrontendSecurityHooks, 'function');

  // Runtime
  const { createShadowSec } = require('../src/runtime/bootstrap/createShadowSec');
  const app = createShadowSec();
  assert.equal(app.name, 'shadowsec');

  const { validateEnvironment } = require('../src/runtime/config/envValidation');
  assert.equal(validateEnvironment({ env: { JWT_SECRET: 'a'.repeat(32) } }), true);

  const { ShadowSecEventBus } = require('../src/runtime/events/EventBus');
  const bus = new ShadowSecEventBus();
  let received = null;
  bus.on(e => { received = e; });
  bus.emit({ type: 'TEST_EVENT' });
  assert.equal(received.type, 'TEST_EVENT');

  const { MemoryEventStore } = require('../src/runtime/storage/MemoryEventStore');
  const store = new MemoryEventStore();
  assert.equal(typeof store.append, 'function');

  const { createMemoryRateLimit } = require('../src/runtime/ratelimit/MemoryRateLimit');
  const limiter = createMemoryRateLimit({ max: 5 });
  assert.equal(limiter('key1').allowed, true);

  const { ShadowSecAuditLogger } = require('../src/runtime/observability/ShadowSecAuditLogger');
  const auditLogger = new ShadowSecAuditLogger({ bus });
  assert.equal(typeof auditLogger.event, 'function');

  const { createIncidentLogger } = require('../src/runtime/audit/incidentLogger');
  assert.equal(typeof createIncidentLogger, 'function');
});
