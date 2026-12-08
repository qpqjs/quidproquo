import {
  actionResult,
  actionResultError,
  askEventTransformResponseResultBase,
  createActionProcessor,
  EitherActionResult,
  ErrorTypeEnum,
  ProcessorFor,
  QPQConfig,
} from '@qpqjs/core';

import { EventInput, EventOutput, InternalEventOutput } from './types';

const getProcessTransformResponseResult = (qpqConfig: QPQConfig): ProcessorFor<typeof askEventTransformResponseResultBase> => {
  return async ({ eventParams: rawEventParams, qpqEventRecordResponses: rawQpqEventRecordResponses }) => {
    // Registered for one event source only, so the base requester's
    // source-agnostic payload is narrowed to this source's types here.
    const eventParams = rawEventParams as EventInput;
    const qpqEventRecordResponses = rawQpqEventRecordResponses as EitherActionResult<InternalEventOutput>[];

    const [customEmailSenderTriggerEvent] = eventParams;
    const [emailSendResponse] = qpqEventRecordResponses;
    if (!emailSendResponse) {
      return actionResultError(ErrorTypeEnum.GenericError, 'Expected one event record response');
    }

    // The user pool sends nothing itself for this trigger, so a failed send must fail the lambda:
    // that is the only way the pool learns the code never went out.
    if (!emailSendResponse.success) {
      return actionResultError(emailSendResponse.error.errorType, emailSendResponse.error.errorText, emailSendResponse.error.errorStack);
    }

    return actionResult<EventOutput>(customEmailSenderTriggerEvent);
  };
};

export const getEventTransformResponseResultActionProcessor = createActionProcessor(
  askEventTransformResponseResultBase,
  getProcessTransformResponseResult,
);
