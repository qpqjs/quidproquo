/** Where the visitor is up to. */
export enum LoginStatus {
  SignedOut = 'SignedOut',
  SigningIn = 'SigningIn',
  /** Past the password, and has to enter a code from an authenticator app. */
  NeedsCode = 'NeedsCode',
  SignedIn = 'SignedIn',
}
