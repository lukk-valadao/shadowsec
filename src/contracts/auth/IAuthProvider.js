/**
 * @interface IAuthProvider
 * Contrato abstrato para provedores de autenticação.
 */
class IAuthProvider {
  async authenticate(credentials) {
    throw new Error('IAuthProvider#authenticate must be implemented.');
  }
}

module.exports = { IAuthProvider };
