import {
  ActionProcessorListResolver,
  actionResultError,
  askUserDirectoryConfirmEmailVerification,
  askUserDirectoryCreateUser,
  askUserDirectoryGetUsers,
  askUserDirectoryGetUsersByAttribute,
  askUserDirectoryRequestEmailVerification,
  askUserDirectorySetPassword,
  askUserDirectorySetUserAttributes,
  composeActionProcessorLayers,
  ErrorTypeEnum,
} from '@qpqjs/core';

import { createWorkOsActionProcessor, findUserDirectoryByAccessToken, findUserDirectoryByName } from './utils';

const processUnsupported = async () => actionResultError(ErrorTypeEnum.NotImplemented, 'This is not supported yet for a user directory on WorkOS');

/**
 * The user directory actions WorkOS does not answer yet. They are still overridden, so that a call for a WorkOS directory
 * fails clearly and never reaches another provider that knows nothing about its users.
 */
export const getUserDirectoryUnsupportedActionProcessor: ActionProcessorListResolver = (qpqConfig, dynamicModuleLoader, baseActionProcessors = {}) =>
  composeActionProcessorLayers(
    qpqConfig,
    dynamicModuleLoader,
    [
      createWorkOsActionProcessor(askUserDirectoryConfirmEmailVerification, findUserDirectoryByAccessToken, processUnsupported),
      createWorkOsActionProcessor(askUserDirectoryCreateUser, findUserDirectoryByName, processUnsupported),
      createWorkOsActionProcessor(askUserDirectoryGetUsers, findUserDirectoryByName, processUnsupported),
      createWorkOsActionProcessor(askUserDirectoryGetUsersByAttribute, findUserDirectoryByName, processUnsupported),
      createWorkOsActionProcessor(askUserDirectoryRequestEmailVerification, findUserDirectoryByName, processUnsupported),
      createWorkOsActionProcessor(askUserDirectorySetPassword, findUserDirectoryByName, processUnsupported),
      createWorkOsActionProcessor(askUserDirectorySetUserAttributes, findUserDirectoryByName, processUnsupported),
    ].map((layer) => (config, loader) => layer(config, loader, baseActionProcessors)),
  );
