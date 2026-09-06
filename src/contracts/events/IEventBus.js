/**
 * @interface IEventBus
 * Contrato abstrato para barramento de eventos de segurança.
 */
class IEventBus {
  emit(event) {
    throw new Error('IEventBus#emit must be implemented.');
  }

  on(listener) {
    throw new Error('IEventBus#on must be implemented.');
  }

  getRecent(limit) {
    throw new Error('IEventBus#getRecent must be implemented.');
  }
}

module.exports = { IEventBus };
