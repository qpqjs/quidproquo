import { awsNamingUtils, qpqConfigAwsUtils } from '@qpqjs/config-aws';
import {
  actionResult,
  actionResultError,
  actionResultErrorFromCaughtError,
  askUserDirectoryGetUserAttributes,
  createActionProcessor,
  ProcessorFor,
  QPQConfig,
  transientErrorMap,
} from '@qpqjs/core';

import { getExportedValue } from '../../../logic/cloudformation/getExportedValue';
import { getUserAttributes } from '../../../logic/cognito/getUserAttributes';
import { resolveUsernameByPreferredUsername } from '../../../logic/cognito/resolveUsernameByPreferredUsername';

const getProcessGetUserAttributes = (qpqConfig: QPQConfig): ProcessorFor<typeof askUserDirectoryGetUserAttributes> => {
  return async ({ userDirectoryName, username }) => {
    const region = qpqConfigAwsUtils.getApplicationModuleDeployRegion(qpqConfig);

    const userPoolId = await getExportedValue(awsNamingUtils.getCFExportNameUserPoolIdFromConfig(userDirectoryName, qpqConfig), region);

    try {
      const resolvedUsername = await resolveUsernameByPreferredUsername(qpqConfig, userDirectoryName, userPoolId, region, username);

      const userAttributes = await getUserAttributes(userPoolId, region, resolvedUsername);

      return actionResult(userAttributes);
    } catch (error: unknown) {
      return actionResultErrorFromCaughtError(error, {
        ...transientErrorMap(),
        UserNotFoundException: () => actionResultError(askUserDirectoryGetUserAttributes.errorType.UserNotFound, 'User not found'),
      });
    }
  };
};

export const getUserDirectoryGetUserAttributesActionProcessor = createActionProcessor(askUserDirectoryGetUserAttributes, getProcessGetUserAttributes);
