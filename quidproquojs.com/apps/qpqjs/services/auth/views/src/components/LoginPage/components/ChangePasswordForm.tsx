import { Nullable } from '@qpqjs/core';

import { FormEvent, useState } from 'react';

import { ChangePasswordFormProps } from '../types/ChangePasswordFormProps';

/** Changes the password of whoever is signed in. */
export const ChangePasswordForm = ({ onChangePassword }: ChangePasswordFormProps) => {
  const [isBusy, setIsBusy] = useState(false);
  const [isChanged, setIsChanged] = useState(false);
  const [error, setError] = useState<Nullable<string>>(null);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const form = event.currentTarget;
    const fields = new FormData(form);

    setIsBusy(true);
    setIsChanged(false);
    const refusal = await onChangePassword(String(fields.get('oldPassword')), String(fields.get('newPassword')));
    setIsBusy(false);
    setError(refusal);
    setIsChanged(refusal === null);

    if (refusal === null) {
      form.reset();
    }
  };

  return (
    <form className="login__change" method="post" onSubmit={onSubmit}>
      <label htmlFor="oldPassword">Current password</label>
      <input autoComplete="current-password" id="oldPassword" name="oldPassword" required type="password" />

      <label htmlFor="newPassword">New password</label>
      <input autoComplete="new-password" id="newPassword" name="newPassword" required type="password" />

      <p className="login__error" role="alert">
        {error}
      </p>
      {isChanged && (
        <p className="login__text" role="status">
          Password changed. You are logged out everywhere else.
        </p>
      )}

      <button className="login__secondary" disabled={isBusy} type="submit">
        Change password
      </button>
    </form>
  );
};
