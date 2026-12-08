import { actionResult, askEventMatchStoryBase, createActionProcessor, ProcessorFor, QPQConfig } from '@qpqjs/core';

import { EventInput, MatchResult } from './types';

/**
 * Matches the send function carried by the message. Deployed, the equivalent processor reads it
 * from the directory the lambda serves; locally one process serves every directory, so it comes
 * from the message that says which directory is sending.
 */
const getProcessMatchStory = (qpqConfig: QPQConfig): ProcessorFor<typeof askEventMatchStoryBase> => {
  return async ({ eventParams }) => {
    const [event] = eventParams as EventInput;

    return actionResult<MatchResult>({ runtime: event.runtime, runtimeOptions: {} });
  };
};

/** The match story processor for a local user directory email. */
export const getEventMatchStoryActionProcessor = createActionProcessor(askEventMatchStoryBase, getProcessMatchStory);
