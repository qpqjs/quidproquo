/**
 * Why a user directory is sending someone a code. The values are written to logs, so a member's
 * value must never change.
 */
export enum UserDirectoryEmailKind {
  /** The user asked to reset a forgotten password. The code confirms the reset. */
  ResetPassword = 'ResetPassword',
  /** The user's email address was set or changed. The code proves they own it. */
  VerifyEmail = 'VerifyEmail',
  /** An admin created the account. The code is its temporary password. */
  NewAccount = 'NewAccount',
  /** The user signed themselves up. The code confirms the new account. */
  ConfirmSignUp = 'ConfirmSignUp',
  /** The user is signing in and the code is their one-time sign in code. */
  SignInCode = 'SignInCode',
}
