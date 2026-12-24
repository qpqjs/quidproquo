import { UserDirectoryIdentityProvider } from '@qpqjs/core';

import { FormEvent } from 'react';

import { LoginFormProps } from '../types/LoginFormProps';

/** The email and password form. The fields are read on submit, so the password is never held in React state. */
export const LoginForm = ({ error, isBusy, onSignIn, onIdentityProvider }: LoginFormProps) => {
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const fields = new FormData(event.currentTarget);
    onSignIn(String(fields.get('email')).trim(), String(fields.get('password')));
  };

  // method="post" so that a submit before the page is ready can never put the password in the address bar.
  return (
    <form className="login__panel" method="post" onSubmit={onSubmit}>
      <h1>Log in</h1>

      <label htmlFor="email">Email</label>
      <input autoComplete="username" autoFocus id="email" name="email" required type="email" />

      <label htmlFor="password">Password</label>
      <input autoComplete="current-password" id="password" name="password" required type="password" />

      <p className="login__error" role="alert">
        {error}
      </p>

      <button disabled={isBusy} type="submit">
        {isBusy ? 'Logging in' : 'Log in'}
      </button>
      <button className="login__secondary" disabled={isBusy} onClick={() => onIdentityProvider(UserDirectoryIdentityProvider.Google)} type="button">
        Continue with Google
      </button>
      <button className="login__secondary" disabled={isBusy} onClick={() => onIdentityProvider(UserDirectoryIdentityProvider.Apple)} type="button">
        Continue with Apple
      </button>

      <a className="login__link" href="/login/forgot">
        Forgot your password?
      </a>
    </form>
  );
};
