const src = require('./src');

module.exports = {
  ...src,
  validation: require('./validation'),
  middleware: require('./middleware'),
  runtime: require('./runtime'),
  encryption: require('./encryption'),
  observability: require('./observability'),
  audit: require('./audit'),
  adapters: require('./adapters'),
  config: require('./config'),
  policies: require('./policies'),
};
