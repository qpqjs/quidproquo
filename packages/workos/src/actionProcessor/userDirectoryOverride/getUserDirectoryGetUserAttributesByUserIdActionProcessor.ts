import { actionResult, actionResultError, actionResultErrorFromCaughtError, askUserDirectoryGetUserAttributesByUserId } from '@qpqjs/core';

import { getUserAttributesByUserId } from '../../logic/getUserAttributesByUserId';
import { WorkOsProcessor } from './types';
import { createWorkOsActionProcessor, findUserDirectoryByName, workOsTransientErrorMap } from './utils';

const processGetUserAttributesByUserId: WorkOsProcessor<typeof askUserDirectoryGetUserAttributesByUserId> = async ({ userId }, { getApiKey }) => {
  try {
    return actionResult(await getUserAttributesByUserId(await getApiKey(), userId));
  } catch (error: unknown) {
    return actionResultErrorFromCaughtError(error, {
      ...workOsTransientErrorMap(),
      WorkOsHttp404: () => actionResultError(askUserDirectoryGetUserAttributesByUserId.errorType.UserNotFound, 'User not found'),
    });
  }
};

export const getUserDirectoryGetUserAttributesByUserIdActionProcessor = createWorkOsActionProcessor(
  askUserDirectoryGetUserAttributesByUserId,
  findUserDirectoryByName,
  processGetUserAttributesByUserId,
);
