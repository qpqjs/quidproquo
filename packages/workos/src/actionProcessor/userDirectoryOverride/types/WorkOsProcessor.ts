import { AnyActionRequesterFunction, ProcessorFor } from '@qpqjs/core';

import { WorkOsProcessorContext } from './WorkOsProcessorContext';

/** Answers one user directory action for a directory that is on WorkOS. */
export type WorkOsProcessor<TRequester extends AnyActionRequesterFunction> = (
  payload: Parameters<ProcessorFor<TRequester>>[0],
  context: WorkOsProcessorContext,
) => ReturnType<ProcessorFor<TRequester>>;
