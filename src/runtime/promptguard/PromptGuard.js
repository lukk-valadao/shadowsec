const { PromptGuard: CorePromptGuard, PromptGuardEngine } = require('../../core/promptguard/PromptGuardEngine');
const { globalEventBus } = require('../events/EventBus');

class PromptGuard extends CorePromptGuard {
  constructor(options = {}) {
    super({
      eventBus: options.eventBus !== undefined ? options.eventBus : globalEventBus,
      ...options,
    });
  }
}

module.exports = {
  PromptGuard,
  PromptGuardEngine,
};
