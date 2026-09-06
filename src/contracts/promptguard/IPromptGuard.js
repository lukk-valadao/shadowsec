/**
 * @interface IPromptGuard
 * Contrato abstrato para analisadores de injeção de prompt.
 */
class IPromptGuard {
  analyze(text) {
    throw new Error('IPromptGuard#analyze must be implemented.');
  }

  isPromptInjection(text) {
    throw new Error('IPromptGuard#isPromptInjection must be implemented.');
  }

  sanitize(text) {
    throw new Error('IPromptGuard#sanitize must be implemented.');
  }
}

module.exports = { IPromptGuard };
