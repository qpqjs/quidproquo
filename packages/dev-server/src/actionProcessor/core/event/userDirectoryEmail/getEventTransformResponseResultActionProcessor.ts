import {
  actionResult,
  actionResultError,
  askEventTransformResponseResultBase,
  createActionProcessor,
  ErrorTypeEnum,
  ProcessorFor,
  QPQConfig,
} from '@qpqjs/core';

import { EventOutput } from './types';

/**
 * Passes a failed send on as the event's error, so the request that asked for the code fails the
 * same way it does deployed, where a send function that throws fails the user pool's request.
 */
const getProcessTransformResponseResult = (qpqConfig: QPQConfig): ProcessorFor<typeof askEventTransformResponseResultBase> => {
  return async ({ qpqEventRecordResponses }) => {
    const [record] = qpqEventRecordResponses;
    if (!record) {
      return actionResultError(ErrorTypeEnum.GenericError, 'Expected one event record response');
    }

    if (!record.success) {
      return actionResultError(record.error.errorType, record.error.errorText, record.error.errorStack);
    }

    return actionResult<EventOutput>(void 0);
  };
};

/** The transform response processor for a local user directory email. */
export const getEventTransformResponseResultActionProcessor = createActionProcessor(
  askEventTransformResponseResultBase,
  getProcessTransformResponseResult,
);
