import { UserDirectoryEmailKind } from '@qpqjs/webserver';

import { describe, expect, it } from 'vitest';

import { getUserDirectoryEmailKindFromTriggerSource } from './getUserDirectoryEmailKindFromTriggerSource';

describe('getUserDirectoryEmailKindFromTriggerSource', () => {
  it.each([
    ['CustomEmailSender_ForgotPassword', UserDirectoryEmailKind.ResetPassword],
    ['CustomEmailSender_UpdateUserAttribute', UserDirectoryEmailKind.VerifyEmail],
    ['CustomEmailSender_VerifyUserAttribute', UserDirectoryEmailKind.VerifyEmail],
    ['CustomEmailSender_AdminCreateUser', UserDirectoryEmailKind.NewAccount],
    ['CustomEmailSender_SignUp', UserDirectoryEmailKind.ConfirmSignUp],
    ['CustomEmailSender_ResendCode', UserDirectoryEmailKind.ConfirmSignUp],
    ['CustomEmailSender_Authentication', UserDirectoryEmailKind.SignInCode],
  ])('maps %s to %s', (triggerSource: string, expected: UserDirectoryEmailKind) => {
    expect(getUserDirectoryEmailKindFromTriggerSource(triggerSource)).toBe(expected);
  });

  it('answers null for a trigger source that carries no code', () => {
    expect(getUserDirectoryEmailKindFromTriggerSource('CustomEmailSender_AccountTakeOverNotification')).toBeNull();
    expect(getUserDirectoryEmailKindFromTriggerSource('toString')).toBeNull();
  });
});
