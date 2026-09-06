const { createShadowSec, mergePolicy } = require('../src/runtime/bootstrap/createShadowSec');
const envValidation = require('./envValidation');

module.exports = {
  createShadowSec,
  mergePolicy,
  ...envValidation,
};
