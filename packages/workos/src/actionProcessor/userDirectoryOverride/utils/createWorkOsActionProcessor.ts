import {
  ActionProcessorListResolver,
  actionResultError,
  AnyActionRequesterFunction,
  askConfigGetSecret,
  createActionProcessor,
  ErrorTypeEnum,
  Nullable,
  processAction,
  ProcessorFor,
  QPQConfig,
} from '@qpqjs/core';

import { WorkOsUserDirectoryQPQConfigSetting } from '../../../config/settings/workOsUserDirectory/types';
import { WorkOsProcessor } from '../types';

type FindUserDirectory<TRequester extends AnyActionRequesterFunction> = (
  payload: Parameters<ProcessorFor<TRequester>>[0],
  qpqConfig: QPQConfig,
) => Nullable<WorkOsUserDirectoryQPQConfigSetting>;

/**
 * Builds an override for a user directory action. `findUserDirectory` says which WorkOS directory a call is for. When it
 * is for none, the call goes to the processor this one replaced, so directories that are not on WorkOS work as before.
 */
export const createWorkOsActionProcessor = <TRequester extends AnyActionRequesterFunction>(
  requester: TRequester,
  findUserDirectory: FindUserDirectory<TRequester>,
  workOsProcessor: WorkOsProcessor<TRequester>,
): ActionProcessorListResolver =>
  createActionProcessor(requester, (qpqConfig, _dynamicModuleLoader, baseActionProcessors): ProcessorFor<TRequester> => {
    const baseProcessor = baseActionProcessors?.[requester.actionType];

    return async (payload, session, actionProcessors, logger, updateSession, dynamicModuleLoader, streamRegistry) => {
      const userDirectory = findUserDirectory(payload, qpqConfig);

      if (!userDirectory) {
        return baseProcessor
          ? baseProcessor(payload, session, actionProcessors, logger, updateSession, dynamicModuleLoader, streamRegistry)
          : actionResultError(ErrorTypeEnum.NotImplemented, 'This user directory is not on WorkOS and there is no other provider for it');
      }

      // Run directly, not yielded from a story, so the key is never written to a log as an action's result.
      const getApiKey = async (): Promise<string> => {
        const [apiKey, error] = await processAction(
          { type: askConfigGetSecret.actionType, payload: { secretName: userDirectory.apiKeySecretName } },
          actionProcessors,
          session,
          logger,
          updateSession,
          dynamicModuleLoader,
          streamRegistry,
        );

        if (error || !apiKey) {
          throw Object.assign(new Error(`Unable to read the secret '${userDirectory.apiKeySecretName}'`), { name: 'WorkOsApiKeyUnavailable' });
        }

        return apiKey;
      };

      return workOsProcessor(payload, { userDirectory, session, updateSession, getApiKey });
    };
  });
