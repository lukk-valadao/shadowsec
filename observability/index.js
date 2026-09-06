const obs = require('../src/runtime/observability');
const { createPostgresEventStore } = require('../src/adapters/storage/postgres/PostgresEventStore');

module.exports = {
  ...obs,
  createPostgresEventStore,
};
