import { Nullable } from '@qpqjs/core';
import { UserDirectoryEmailKind } from '@qpqjs/webserver';

/** The user pool's custom email sender trigger sources that carry a code, by the kind of email each one asks for. */
const emailKindByTriggerSource = new Map<string, UserDirectoryEmailKind>([
  ['CustomEmailSender_ForgotPassword', UserDirectoryEmailKind.ResetPassword],
  ['CustomEmailSender_UpdateUserAttribute', UserDirectoryEmailKind.VerifyEmail],
  ['CustomEmailSender_VerifyUserAttribute', UserDirectoryEmailKind.VerifyEmail],
  ['CustomEmailSender_AdminCreateUser', UserDirectoryEmailKind.NewAccount],
  ['CustomEmailSender_SignUp', UserDirectoryEmailKind.ConfirmSignUp],
  ['CustomEmailSender_ResendCode', UserDirectoryEmailKind.ConfirmSignUp],
  ['CustomEmailSender_Authentication', UserDirectoryEmailKind.SignInCode],
]);

/** The kind of email a custom email sender trigger source asks for, or null for one that carries no code to send. */
export const getUserDirectoryEmailKindFromTriggerSource = (triggerSource: string): Nullable<UserDirectoryEmailKind> =>
  emailKindByTriggerSource.get(triggerSource) ?? null;
