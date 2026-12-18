/**
 * Text Standardizer – User-recoverable error class.
 * Ported from OemUserError in overviewapi.php.
 */

export class UserError extends Error {
  /**
   * @param {string} message Safe user-facing error message (HTTP 422)
   */
  constructor(message) {
    super(message);
    this.name = "UserError";
  }
}
