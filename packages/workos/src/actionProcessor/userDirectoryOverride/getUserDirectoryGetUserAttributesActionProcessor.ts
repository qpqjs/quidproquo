import { actionResult, actionResultError, actionResultErrorFromCaughtError, askUserDirectoryGetUserAttributes } from '@qpqjs/core';

import { getUserAttributes } from '../../logic/getUserAttributes';
import { WorkOsProcessor } from './types';
import { createWorkOsActionProcessor, findUserDirectoryByName, workOsTransientErrorMap } from './utils';

const userNotFound = () => actionResultError(askUserDirectoryGetUserAttributes.errorType.UserNotFound, 'User not found');

const processGetUserAttributes: WorkOsProcessor<typeof askUserDirectoryGetUserAttributes> = async ({ username }, { getApiKey }) => {
  try {
    const userAttributes = await getUserAttributes(await getApiKey(), username);

    return userAttributes ? actionResult(userAttributes) : userNotFound();
  } catch (error: unknown) {
    return actionResultErrorFromCaughtError(error, { ...workOsTransientErrorMap(), WorkOsHttp404: userNotFound });
  }
};

export const getUserDirectoryGetUserAttributesActionProcessor = createWorkOsActionProcessor(
  askUserDirectoryGetUserAttributes,
  findUserDirectoryByName,
  processGetUserAttributes,
);
