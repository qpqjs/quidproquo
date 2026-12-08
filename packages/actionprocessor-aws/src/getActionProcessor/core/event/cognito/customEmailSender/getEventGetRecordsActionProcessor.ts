import {
  actionResult,
  actionResultError,
  actionResultErrorFromCaughtError,
  askEventGetRecordsBase,
  createActionProcessor,
  ErrorTypeEnum,
  Nullable,
  ProcessorFor,
  QPQConfig,
} from '@qpqjs/core';

import { decryptCustomSenderCode } from '../../../../../logic/cognito/decryptCustomSenderCode';
import { getQpqAttributesFromCognitoStringMap } from '../../../../../logic/cognito/getQpqAttributesFromCognitoStringMap';
import { getUserDirectoryEmailKindFromTriggerSource } from '../utils/getUserDirectoryEmailKindFromTriggerSource';
import { EventInput, InternalEventRecord } from './types';

const getProcessGetRecords = (qpqConfig: QPQConfig, senderKeyArn: string): ProcessorFor<typeof askEventGetRecordsBase> => {
  return async ({ eventParams }) => {
    // Registered for one event source only, so the base requester's
    // source-agnostic payload is narrowed to this source's types here.
    const [customEmailSenderTriggerEvent] = eventParams as EventInput;

    const kind = getUserDirectoryEmailKindFromTriggerSource(customEmailSenderTriggerEvent.triggerSource);
    if (!kind) {
      return actionResultError(ErrorTypeEnum.NotImplemented, `No email is sent for [${customEmailSenderTriggerEvent.triggerSource}]`);
    }

    // Every trigger source with an email kind carries a code and the user's attributes.
    const { code: encryptedCode, userAttributes } = customEmailSenderTriggerEvent.request as {
      code: Nullable<string>;
      userAttributes: Record<string, string>;
    };

    const email = userAttributes['email'];
    if (!encryptedCode || !email) {
      return actionResultError(ErrorTypeEnum.Invalid, 'The email sender event has no code or no email address to send it to');
    }

    try {
      const internalEventRecord: InternalEventRecord = {
        kind,
        code: await decryptCustomSenderCode(senderKeyArn, encryptedCode),
        email,
        username: customEmailSenderTriggerEvent.userName,
        userAttributes: getQpqAttributesFromCognitoStringMap(userAttributes),
      };

      return actionResult([internalEventRecord]);
    } catch (error: unknown) {
      // No decrypt failure maps to a catalog entry here; anything thrown becomes GenericError.
      return actionResultErrorFromCaughtError(error);
    }
  };
};

/** The ARN of the key the user pool encrypts its codes with comes from the handler, which reads it from the lambda environment once. */
export const getEventGetRecordsActionProcessor = (senderKeyArn: string) =>
  createActionProcessor(askEventGetRecordsBase, (qpqConfig) => getProcessGetRecords(qpqConfig, senderKeyArn));
