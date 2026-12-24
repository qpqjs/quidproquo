import {
  actionResult,
  actionResultError,
  actionResultErrorFromCaughtError,
  askUserDirectoryAssociateSoftwareToken,
  ErrorTypeEnum,
} from '@qpqjs/core';

import { associateSoftwareToken } from '../../logic/associateSoftwareToken';
import { WorkOsProcessor } from './types';
import { createWorkOsActionProcessor, findUserDirectoryByName, workOsTransientErrorMap } from './utils';

const processAssociateSoftwareToken: WorkOsProcessor<typeof askUserDirectoryAssociateSoftwareToken> = async (
  { session },
  { userDirectory, getApiKey },
) => {
  try {
    return actionResult(await associateSoftwareToken(await getApiKey(), userDirectory.clientId, session));
  } catch (error: unknown) {
    return actionResultErrorFromCaughtError(error, {
      ...workOsTransientErrorMap(),
      InvalidPendingLogin: () => actionResultError(ErrorTypeEnum.Unauthorized, 'The login session is invalid or has expired'),
    });
  }
};

export const getUserDirectoryAssociateSoftwareTokenActionProcessor = createWorkOsActionProcessor(
  askUserDirectoryAssociateSoftwareToken,
  findUserDirectoryByName,
  processAssociateSoftwareToken,
);
