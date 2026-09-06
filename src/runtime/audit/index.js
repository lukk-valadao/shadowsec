const { AuditLogger } = require('../../core/audit/AuditLogger');
const { createIncidentLogger } = require('./incidentLogger');
const { createSecurityReport } = require('./securityReport');

module.exports = {
  AuditLogger,
  createIncidentLogger,
  createSecurityReport,
};
