const express = require('./express');
const whatsapp = require('./whatsapp');
const frontend = require('./frontend');
const storage = require('./storage');

module.exports = {
  ...express,
  ...whatsapp,
  ...frontend,
  ...storage,
  express,
  whatsapp,
  frontend,
  storage,
};
