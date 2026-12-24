import { FormEvent, useState } from 'react';

import { ForgotPasswordFormProps } from '../types/ForgotPasswordFormProps';

enum ForgotPasswordStep {
  Ready = 'Ready',
  Sending = 'Sending',
  Sent = 'Sent',
  Failed = 'Failed',
}

/** Asks for a reset email. Says the same thing whether or not the account exists. */
export const ForgotPasswordForm = ({ onForgotPassword }: ForgotPasswordFormProps) => {
  const [step, setStep] = useState(ForgotPasswordStep.Ready);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const email = String(new FormData(event.currentTarget).get('email')).trim();
    setStep(ForgotPasswordStep.Sending);
    setStep((await onForgotPassword(email)) ? ForgotPasswordStep.Sent : ForgotPasswordStep.Failed);
  };

  return (
    <form className="login__panel" method="post" onSubmit={onSubmit}>
      <h1>Reset your password</h1>

      {step === ForgotPasswordStep.Sent ? (
        <p className="login__text" role="status">
          If that email has an account, a reset link is on its way.
        </p>
      ) : (
        <>
          <label htmlFor="email">Email</label>
          <input autoComplete="username" autoFocus id="email" name="email" required type="email" />

          <p className="login__error" role="alert">
            {step === ForgotPasswordStep.Failed && 'That did not work. Try again in a minute.'}
          </p>

          <button disabled={step === ForgotPasswordStep.Sending} type="submit">
            Send reset link
          </button>
        </>
      )}

      <a className="login__link" href="/login">
        Back to log in
      </a>
    </form>
  );
};
