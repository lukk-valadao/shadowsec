const { Aes256Gcm } = require('../src/core/encryption/aes256gcm');
const { SessionEncryption } = require('../legacy/sessionEncryptionLegacy');

module.exports = {
  Aes256Gcm,
  SessionEncryption,
};
