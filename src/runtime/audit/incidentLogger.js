const { AuditLogger } = require('../../core/audit/AuditLogger');

function createIncidentLogger(options = {}) {
  const audit = options.audit || new AuditLogger({
    service: options.service || 'shadowsec-incident',
    sink: options.sink,
  });

  return {
    logIncident(type, payload = {}) {
      return audit.security(type, {
        severity: payload.severity || 'high',
        ...payload,
      });
    },
    logRuntimeEvent(type, payload = {}) {
      return audit.event(type, payload);
    },
  };
}

module.exports = {
  createIncidentLogger,
};
