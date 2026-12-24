/** A login `session` value that is expired, changed, or for a different step. The user has to log in again. */
export class InvalidPendingLoginError extends Error {
  constructor() {
    super('The login session is invalid or has expired');
    this.name = 'InvalidPendingLogin';
  }
}
