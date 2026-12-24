import { FormEvent, useEffect, useState } from 'react';

import { ResetPasswordFormProps } from '../types/ResetPasswordFormProps';

/** Sets a new password, for someone who followed a reset link. */
export const ResetPasswordForm = ({ error, isBusy, onResetPassword }: ResetPasswordFormProps) => {
  const [token] = useState(() => new URLSearchParams(window.location.search).get('token'));

  // The token can take over the account, so it should not stay in the address bar or the history.
  useEffect(() => window.history.replaceState(null, '', '/login/reset'), []);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (token) {
      onResetPassword(token, String(new FormData(event.currentTarget).get('password')));
    }
  };

  return (
    <form className="login__panel" method="post" onSubmit={onSubmit}>
      <h1>Choose a new password</h1>

      {token && (
        <>
          <label htmlFor="password">New password</label>
          <input autoComplete="new-password" autoFocus id="password" name="password" required type="password" />
        </>
      )}

      <p className="login__error" role="alert">
        {token ? error : 'That reset link is not complete. Ask for a new one.'}
      </p>

      {token && (
        <button disabled={isBusy} type="submit">
          Set password
        </button>
      )}

      <a className="login__link" href="/login/forgot">
        Send me a new link
      </a>
    </form>
  );
};
