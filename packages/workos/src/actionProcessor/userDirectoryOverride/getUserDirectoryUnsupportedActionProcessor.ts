import {
  ActionProcessorListResolver,
  actionResultError,
  askUserDirectoryAssociateSoftwareToken,
  askUserDirectoryChangePassword,
  askUserDirectoryConfirmEmailVerification,
  askUserDirectoryConfirmForgotPassword,
  askUserDirectoryCreateUser,
  askUserDirectoryForgotPassword,
  askUserDirectoryGetUsers,
  askUserDirectoryGetUsersByAttribute,
  askUserDirectoryRequestEmailVerification,
  askUserDirectoryRespondToAuthChallenge,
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
      createWorkOsActionProcessor(askUserDirectoryAssociateSoftwareToken, findUserDirectoryByName, processUnsupported),
      createWorkOsActionProcessor(askUserDirectoryChangePassword, findUserDirectoryByAccessToken, processUnsupported),
      createWorkOsActionProcessor(askUserDirectoryConfirmEmailVerification, findUserDirectoryByAccessToken, processUnsupported),
      createWorkOsActionProcessor(askUserDirectoryConfirmForgotPassword, findUserDirectoryByName, processUnsupported),
      createWorkOsActionProcessor(askUserDirectoryCreateUser, findUserDirectoryByName, processUnsupported),
      createWorkOsActionProcessor(askUserDirectoryForgotPassword, findUserDirectoryByName, processUnsupported),
      createWorkOsActionProcessor(askUserDirectoryGetUsers, findUserDirectoryByName, processUnsupported),
      createWorkOsActionProcessor(askUserDirectoryGetUsersByAttribute, findUserDirectoryByName, processUnsupported),
      createWorkOsActionProcessor(askUserDirectoryRequestEmailVerification, findUserDirectoryByName, processUnsupported),
      createWorkOsActionProcessor(askUserDirectoryRespondToAuthChallenge, findUserDirectoryByName, processUnsupported),
      createWorkOsActionProcessor(askUserDirectorySetPassword, findUserDirectoryByName, processUnsupported),
      createWorkOsActionProcessor(askUserDirectorySetUserAttributes, findUserDirectoryByName, processUnsupported),
    ].map((layer) => (config, loader) => layer(config, loader, baseActionProcessors)),
  );
