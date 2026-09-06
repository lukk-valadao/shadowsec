const core = require('../src/core');
const { createShadowSec, mergePolicy } = require('../src/runtime/bootstrap/createShadowSec');

module.exports = {
  createShadowSec,
  mergePolicy,
  ...core,
};
