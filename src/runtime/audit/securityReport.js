function createSecurityReport(events = []) {
  return {
    generatedAt: new Date().toISOString(),
    totalEvents: events.length,
    events,
  };
}

module.exports = {
  createSecurityReport,
};
