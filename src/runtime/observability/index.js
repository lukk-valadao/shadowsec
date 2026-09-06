const { AuditLogger } = require('../../core/audit/AuditLogger');
const { ShadowSecAuditLogger } = require('./ShadowSecAuditLogger');
const { ShadowSecEventBus, globalEventBus } = require('../events/EventBus');
const { MemoryEventStore, summarizeEvents } = require('../storage/MemoryEventStore');
const { sanitize } = require('../../core/redaction/sanitizer');
const { serializeEvent, createTraceId } = require('../events/serializers');
const { normalizeSeverity, highestSeverity, severityRank } = require('../../core/severity/severityRank');

function createSecurityLogger(options = {}) {
  return new AuditLogger({
    service: options.service || 'shadowsec-observability',
    sink: options.sink,
  });
}

function createTraceContext(input = {}) {
  return {
    traceId: input.traceId || `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    source: input.source || 'unknown',
    startedAt: new Date().toISOString(),
  };
}

function createMetricsPlaceholder() {
  const counters = new Map();

  return {
    increment(name, value = 1) {
      counters.set(name, (counters.get(name) || 0) + value);
      return counters.get(name);
    },
    snapshot() {
      return Object.fromEntries(counters.entries());
    },
  };
}

module.exports = {
  createSecurityLogger,
  createTraceContext,
  createMetricsPlaceholder,
  ShadowSecAuditLogger,
  ShadowSecEventBus,
  globalEventBus,
  MemoryEventStore,
  summarizeEvents,
  sanitize,
  serializeEvent,
  createTraceId,
  normalizeSeverity,
  highestSeverity,
  severityRank,
};
