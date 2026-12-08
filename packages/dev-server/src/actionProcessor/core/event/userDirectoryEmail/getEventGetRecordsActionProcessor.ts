import { actionResult, askEventGetRecordsBase, createActionProcessor, ProcessorFor, QPQConfig } from '@qpqjs/core';

import { EventInput, InternalEventRecord } from './types';

/**
 * Hands back the one email the message carries. The dev server builds the record in its final
 * shape, so this is a passthrough where the deployed processor has to decrypt the code first.
 */
const getProcessGetRecords = (qpqConfig: QPQConfig): ProcessorFor<typeof askEventGetRecordsBase> => {
  return async ({ eventParams }) => {
    // Registered for one event source only, so the base requester's
    // source-agnostic payload is narrowed to this source's types here.
    const [event] = eventParams as EventInput;

    return actionResult<InternalEventRecord[]>([event.record]);
  };
};

/** The get records processor for a local user directory email. */
export const getEventGetRecordsActionProcessor = createActionProcessor(askEventGetRecordsBase, getProcessGetRecords);
