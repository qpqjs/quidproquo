import {
  actionResult,
  actionResultError,
  actionResultErrorFromCaughtError,
  askUserDirectoryCompleteIdentityProviderSignIn,
  ErrorTypeEnum,
} from '@qpqjs/core';

import { completeIdentityProviderSignIn } from '../../logic/completeIdentityProviderSignIn';
import { WorkOsProcessor } from './types';
import { createWorkOsActionProcessor, findUserDirectoryByName, workOsTransientErrorMap } from './utils';

const { errorType } = askUserDirectoryCompleteIdentityProviderSignIn;

const refused = () => actionResultError(errorType.Unauthorized, 'That login could not be finished, or this person may not log in');

const notSupported = () =>
  actionResultError(ErrorTypeEnum.NotImplemented, 'This account needs another step to sign in, and that is not supported yet');

const processComplete: WorkOsProcessor<typeof askUserDirectoryCompleteIdentityProviderSignIn> = async (
  { code, codeVerifier },
  { userDirectory, getApiKey },
) => {
  try {
    return actionResult(await completeIdentityProviderSignIn(await getApiKey(), userDirectory.clientId, code, codeVerifier));
  } catch (error: unknown) {
    return actionResultErrorFromCaughtError(error, {
      ...workOsTransientErrorMap(errorType.LimitExceeded),
      email_verification_required: notSupported,
      organization_selection_required: notSupported,
      sso_required: notSupported,
      // Used or expired codes, and people with no account while sign up is off. WorkOS does not list the codes for these.
      WorkOsHttp400: refused,
      WorkOsHttp403: refused,
      WorkOsHttp404: refused,
      WorkOsHttp422: refused,
    });
  }
};

export const getUserDirectoryCompleteIdentityProviderSignInActionProcessor = createWorkOsActionProcessor(
  askUserDirectoryCompleteIdentityProviderSignIn,
  findUserDirectoryByName,
  processComplete,
);
