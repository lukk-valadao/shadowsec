class MemoryEventStore {
  constructor(options = {}) {
    this.limit = options.limit || 1000;
    this.events = [];
  }

  async append(event) {
    this.events.unshift(event);
    if (this.events.length > this.limit) {
      this.events.pop();
    }
    return event;
  }

  async list(options = {}) {
    const limit = Math.min(options.limit || 100, this.limit);
    return this.events.slice(0, limit);
  }

  async summary() {
    return summarizeEvents(this.events);
  }
}

function summarizeEvents(events = []) {
  return {
    total: events.length,
    last24h: events.filter(event => Date.now() - new Date(event.timestamp).getTime() <= 24 * 60 * 60 * 1000).length,
    bySeverity: events.reduce((acc, event) => {
      acc[event.severity] = (acc[event.severity] || 0) + 1;
      return acc;
    }, {}),
  };
}

module.exports = {
  MemoryEventStore,
  summarizeEvents,
};
