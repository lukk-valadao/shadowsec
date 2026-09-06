/**
 * @interface ITokenService
 * Contrato abstrato para emissão e validação de tokens de segurança.
 */
class ITokenService {
  sign(payload, options = {}) {
    throw new Error('ITokenService#sign must be implemented.');
  }

  verify(token, options = {}) {
    throw new Error('ITokenService#verify must be implemented.');
  }
}

module.exports = { ITokenService };
