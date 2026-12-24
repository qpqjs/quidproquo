import { FormEvent } from 'react';

import { CodeFormProps } from '../types/CodeFormProps';
import { AuthenticatorSetup } from './AuthenticatorSetup';

/** Asks for a code from an authenticator app, and helps set the app up the first time. */
export const CodeForm = ({ challenge, error, isBusy, onCode, onCancel }: CodeFormProps) => {
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const form = event.currentTarget;
    onCode(String(new FormData(form).get('code')).replace(/\s/g, ''));
    form.reset();
  };

  return (
    <form className="login__panel" method="post" onSubmit={onSubmit}>
      <h1>{challenge.secretCode ? 'Set up your authenticator' : 'Enter your code'}</h1>

      {challenge.secretCode ? (
        <AuthenticatorSetup email={challenge.email} secretCode={challenge.secretCode} />
      ) : (
        <p className="login__text">Open your authenticator app and enter the 6 digit code.</p>
      )}

      <label htmlFor="code">Code</label>
      <input autoComplete="one-time-code" autoFocus id="code" inputMode="numeric" name="code" pattern="[0-9 ]{6,7}" required />

      <p className="login__error" role="alert">
        {error}
      </p>

      <button disabled={isBusy} type="submit">
        {isBusy ? 'Checking' : 'Continue'}
      </button>
      <button className="login__secondary" onClick={() => onCancel()} type="button">
        Start again
      </button>
    </form>
  );
};
