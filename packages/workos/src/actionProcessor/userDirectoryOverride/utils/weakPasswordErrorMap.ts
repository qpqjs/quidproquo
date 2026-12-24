import { actionResultError, ErrorMap } from '@qpqjs/core';

/** The error map entries for a new password WorkOS will not accept. Pass the action's own error for that. */
export const weakPasswordErrorMap = (invalidNewPasswordErrorType: string): ErrorMap => {
  const weakPassword = () => actionResultError(invalidNewPasswordErrorType, 'New password does not meet the password policy');

  return {
    password_strength_error: weakPassword,
    password_too_weak: weakPassword,
    // WorkOS does not list its codes for this, and a failed validation here can only be about the new password.
    WorkOsHttp422: weakPassword,
  };
};
