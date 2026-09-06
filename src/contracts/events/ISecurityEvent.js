/**
 * @interface ISecurityEvent
 * Definição contratual do evento de segurança padronizado.
 */
class ISecurityEvent {
  constructor(data = {}) {
    this.id = data.id;
    this.type = data.type;
    this.severity = data.severity;
    this.source = data.source;
    this.traceId = data.traceId;
    this.timestamp = data.timestamp;
    this.metadata = data.metadata;
  }
}

module.exports = { ISecurityEvent };
