/**
 * @interface IValidator
 * Contrato abstrato para motores de validação de esquemas.
 */
class IValidator {
  parse(schema, payload) {
    throw new Error('IValidator#parse must be implemented.');
  }

  formatIssues(error) {
    throw new Error('IValidator#formatIssues must be implemented.');
  }
}

module.exports = { IValidator };
