import { actionResult, actionResultErrorFromCaughtError, askUserDirectoryForgotPassword, AuthenticationDeliveryDetails } from '@qpqjs/core';

import { forgotPassword } from '../../logic/forgotPassword';
import { WorkOsProcessor } from './types';
import { createWorkOsActionProcessor, findUserDirectoryByName, maskEmail, workOsTransientErrorMap } from './utils';

const processForgotPassword: WorkOsProcessor<typeof askUserDirectoryForgotPassword> = async ({ username }, { getApiKey }) => {
  const sent = () =>
    actionResult<AuthenticationDeliveryDetails>({ attributeName: 'email', deliveryMedium: 'EMAIL', destination: maskEmail(username) });

  try {
    await forgotPassword(await getApiKey(), username);

    return sent();
  } catch (error: unknown) {
    return actionResultErrorFromCaughtError(error, {
      ...workOsTransientErrorMap(askUserDirectoryForgotPassword.errorType.LimitExceeded),
      // An unknown email gets the same answer as a real one, so a caller cannot find out who has an account.
      WorkOsHttp404: sent,
    });
  }
};

export const getUserDirectoryForgotPasswordActionProcessor = createWorkOsActionProcessor(
  askUserDirectoryForgotPassword,
  findUserDirectoryByName,
  processForgotPassword,
);
