import { ActionProcessorList, ActionProcessorListResolver, actionResult, AnyActionRequesterFunction, askConfigGetSecret } from '@qpqjs/core';
import { buildTestQpqConfig, invokeProcessor } from '@qpqjs/testing';

import { defineWorkOsUserDirectories } from '../../../config';

type InvokeOptions = {
  session?: unknown;
  updateSession?: unknown;
  baseActionProcessors?: ActionProcessorList;
  actionProcessors?: ActionProcessorList;
};

/** Runs one override with a config where only the `users` directory (client id `client_1`) is on WorkOS. */
export const invokeWorkOsProcessor = async (
  resolver: ActionProcessorListResolver,
  requester: AnyActionRequesterFunction,
  payload: unknown,
  { session, updateSession, baseActionProcessors, actionProcessors }: InvokeOptions = {},
) => {
  const qpqConfig = buildTestQpqConfig([defineWorkOsUserDirectories([{ userDirectoryName: 'users', clientId: 'client_1' }])]);
  const processors = await resolver(qpqConfig, async () => null, baseActionProcessors);

  return invokeProcessor<any>(processors[requester.actionType]!, payload, {
    session,
    updateSession,
    actionProcessors: actionProcessors ?? { [askConfigGetSecret.actionType]: async () => actionResult('sk_test') },
  });
};
