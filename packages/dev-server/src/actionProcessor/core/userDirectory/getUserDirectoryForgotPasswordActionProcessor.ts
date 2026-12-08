import {
  actionResult,
  actionResultError,
  actionResultErrorFromCaughtError,
  askUserDirectoryForgotPassword,
  createActionProcessor,
  ProcessorFor,
  QPQConfig,
} from '@qpqjs/core';
import { UserDirectoryEmailKind } from '@qpqjs/webserver';

import { resolveDevUserDirectory, resolveDevUsername } from '../../../logic/auth/devAuth';
import { sendDevUserDirectoryEmail } from '../../../logic/auth/sendDevUserDirectoryEmail';

/**
 * Answers a forgot password request locally. A directory with its own send function is asked to
 * email a made up code, and a failed send fails the request as it does deployed; any other
 * directory sends nothing. Either way any code is accepted when the password is reset.
 */
const getProcessForgotPassword = (qpqConfig: QPQConfig): ProcessorFor<typeof askUserDirectoryForgotPassword> => {
  return async ({ userDirectoryName, username }) => {
    try {
      const destination = resolveDevUsername(username);

      const sendError = await sendDevUserDirectoryEmail(
        resolveDevUserDirectory(userDirectoryName, qpqConfig),
        UserDirectoryEmailKind.ResetPassword,
        destination,
      );
      if (sendError) {
        return actionResultError(sendError.errorType, sendError.errorText, sendError.errorStack);
      }

      return actionResult({
        attributeName: 'email',
        deliveryMedium: 'EMAIL',
        destination,
      });
    } catch (error: unknown) {
      // An unknown directory is the only local failure here; anything thrown becomes GenericError.
      return actionResultErrorFromCaughtError(error);
    }
  };
};

/** The dev server's forgot password processor. */
export const getUserDirectoryForgotPasswordActionProcessor = createActionProcessor(askUserDirectoryForgotPassword, getProcessForgotPassword);
