/**
 * @interface IHttpAdapter
 * Contrato abstrato para adaptadores de transporte HTTP.
 */
class IHttpAdapter {
  createMiddleware(options = {}) {
    throw new Error('IHttpAdapter#createMiddleware must be implemented.');
  }
}

module.exports = { IHttpAdapter };
