/** What can happen to the login state. */
export enum LoginEffect {
  Start = 'Login/Start',
  SetTokens = 'Login/SetTokens',
  SetUser = 'Login/SetUser',
  Fail = 'Login/Fail',
  Clear = 'Login/Clear',
}
