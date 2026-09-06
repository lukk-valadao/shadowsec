const { PromptGuard, PromptGuardEngine } = require('./promptguard/PromptGuard');
const { scoreRequest } = require('../core/anomaly/simpleScorer');
const { createMemoryRateLimit } = require('./ratelimit/MemoryRateLimit');
const bootstrap = require('./bootstrap');
const config = require('./config');
const events = require('./events');
const storage = require('./storage');
const ratelimit = require('./ratelimit');
const observability = require('./observability');
const audit = require('./audit');

module.exports = {
  PromptGuard,
  PromptGuardEngine,
  createMemoryRateLimit,
  scoreRequest,
  ...bootstrap,
  bootstrap,
  config,
  events,
  storage,
  ratelimit,
  observability,
  audit,
};
