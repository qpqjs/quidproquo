import {
  actionResult,
  actionResultError,
  actionResultErrorFromCaughtError,
  askUserDirectoryRespondToAuthChallenge,
  AuthenticateUserChallenge,
  ErrorTypeEnum,
} from '@qpqjs/core';

import { respondToMfaChallenge } from '../../logic/respondToMfaChallenge';
import { WorkOsProcessor } from './types';
import { createWorkOsActionProcessor, findUserDirectoryByName, workOsTransientErrorMap } from './utils';

const { errorType } = askUserDirectoryRespondToAuthChallenge;

const startAgain = () => actionResultError(errorType.Unauthorized, 'The login session is invalid or has expired');

const incorrectCode = () => actionResultError(errorType.InvalidCode, 'The supplied code is incorrect');

const processRespondToAuthChallenge: WorkOsProcessor<typeof askUserDirectoryRespondToAuthChallenge> = async (
  { authChallenge },
  { userDirectory, getApiKey },
) => {
  if (authChallenge.challenge !== AuthenticateUserChallenge.SOFTWARE_TOKEN_MFA && authChallenge.challenge !== AuthenticateUserChallenge.MFA_SETUP) {
    return actionResultError(ErrorTypeEnum.NotImplemented, 'This kind of challenge is not supported by WorkOS');
  }

  try {
    return actionResult(await respondToMfaChallenge(await getApiKey(), userDirectory.clientId, authChallenge.session, authChallenge.mfaCode));
  } catch (error: unknown) {
    return actionResultErrorFromCaughtError(error, {
      ...workOsTransientErrorMap(errorType.LimitExceeded),
      InvalidPendingLogin: startAgain,
      invalid_grant: startAgain,
      // WorkOS does not say which code a wrong authenticator code gets, so any other refusal of the request is taken as one.
      WorkOsHttp400: incorrectCode,
      WorkOsHttp422: incorrectCode,
    });
  }
};

export const getUserDirectoryRespondToAuthChallengeActionProcessor = createWorkOsActionProcessor(
  askUserDirectoryRespondToAuthChallenge,
  findUserDirectoryByName,
  processRespondToAuthChallenge,
);
