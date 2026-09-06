const { MemoryEventStore, summarizeEvents } = require('../src/runtime/storage/MemoryEventStore');
const { createPostgresEventStore } = require('../src/adapters/storage/postgres/PostgresEventStore');

module.exports = {
  MemoryEventStore,
  createPostgresEventStore,
  summarizeEvents,
};
