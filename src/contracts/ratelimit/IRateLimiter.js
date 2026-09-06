/**
 * @interface IRateLimiter
 * Contrato abstrato para limitadores de taxa de requisições.
 */
class IRateLimiter {
  rateLimit(key) {
    throw new Error('IRateLimiter#rateLimit must be implemented.');
  }
}

module.exports = { IRateLimiter };
