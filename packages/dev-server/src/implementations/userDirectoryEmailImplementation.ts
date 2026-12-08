import { Nullable, QPQConfig, qpqCoreUtils, QpqFunctionRuntime, QpqRuntimeType } from '@qpqjs/core';

import { getUserDirectoryEmailEventProcessor } from '../actionProcessor/core/event/userDirectoryEmail';
import { UserDirectoryEmailMessageWithSession } from '../actionProcessor/core/event/userDirectoryEmail/types';
import { USER_DIRECTORY_EMAIL_BUS_EVENT } from '../actionProcessor/core/event/userDirectoryEmail/USER_DIRECTORY_EMAIL_BUS_EVENT';
import { UserDirectoryEmailRequest } from '../actionProcessor/core/event/userDirectoryEmail/UserDirectoryEmailRequest';
import { eventBus, processEvent } from '../logic';
import { DevServerPluginStop } from '../plugins/types/DevServerPluginStop';
import { ResolvedDevServerConfig } from '../types';

/** A module loader that loads from the service that owns the directory. */
const getDynamicModuleLoader = (qpqConfig: QPQConfig, devServerConfig: ResolvedDevServerConfig) => {
  const serviceName = qpqCoreUtils.getApplicationModuleName(qpqConfig);
  return async (runtime: QpqFunctionRuntime): Promise<any> => devServerConfig.dynamicModuleLoader(serviceName, runtime);
};

/**
 * Listens for user directories asking to email a code and runs the owning directory's send
 * function, the local stand in for the user pool calling it. It answers with the story's result,
 * or with null when the directory has no send function, so the asker never waits on nothing.
 */
export const userDirectoryEmailImplementation = async (devServerConfig: ResolvedDevServerConfig): Promise<Nullable<DevServerPluginStop>> => {
  eventBus.on(USER_DIRECTORY_EMAIL_BUS_EVENT, async (request: UserDirectoryEmailRequest, correlation: string) => {
    const qpqConfig = devServerConfig.qpqConfigs.find((config) => qpqCoreUtils.getApplicationModuleName(config) === request.serviceName);

    const emailSender = qpqConfig
      ? qpqCoreUtils.getOwnedUserDirectoryConfigs(qpqConfig).find((userDirectory) => userDirectory.name === request.directoryName)?.emailSender
      : undefined;

    if (!qpqConfig || !emailSender) {
      eventBus.emit(correlation, null);
      return;
    }

    const message: UserDirectoryEmailMessageWithSession = {
      storySession: { depth: 0, context: {} },
      runtime: emailSender,
      record: request.record,
    };

    const storyResult = await processEvent<UserDirectoryEmailMessageWithSession, void>(
      message,
      qpqConfig,
      getDynamicModuleLoader(qpqConfig, devServerConfig),
      getUserDirectoryEmailEventProcessor,
      QpqRuntimeType.SEND_EMAIL_EVENT,
      (event) => event.storySession,
      devServerConfig,
    );

    eventBus.emit(correlation, storyResult);
  });

  // A listener only: nothing of its own to stop.
  return null;
};
