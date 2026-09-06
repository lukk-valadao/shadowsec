/**
 * @interface IEventStore
 * Contrato abstrato para persistência de eventos de segurança.
 */
class IEventStore {
  async append(event) {
    throw new Error('IEventStore#append must be implemented.');
  }

  async list(options = {}) {
    throw new Error('IEventStore#list must be implemented.');
  }

  async summary() {
    throw new Error('IEventStore#summary must be implemented.');
  }
}

module.exports = { IEventStore };
