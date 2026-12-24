import { ActionProcessorListResolver } from '@qpqjs/core';

import { getUserDirectoryAssociateSoftwareTokenActionProcessor } from './getUserDirectoryAssociateSoftwareTokenActionProcessor';
import { getUserDirectoryAuthenticateUserActionProcessor } from './getUserDirectoryAuthenticateUserActionProcessor';
import { getUserDirectoryChangePasswordActionProcessor } from './getUserDirectoryChangePasswordActionProcessor';
import { getUserDirectoryCompleteIdentityProviderSignInActionProcessor } from './getUserDirectoryCompleteIdentityProviderSignInActionProcessor';
import { getUserDirectoryConfirmForgotPasswordActionProcessor } from './getUserDirectoryConfirmForgotPasswordActionProcessor';
import { getUserDirectoryDecodeAccessTokenActionProcessor } from './getUserDirectoryDecodeAccessTokenActionProcessor';
import { getUserDirectoryForgotPasswordActionProcessor } from './getUserDirectoryForgotPasswordActionProcessor';
import { getUserDirectoryGetUserAttributesActionProcessor } from './getUserDirectoryGetUserAttributesActionProcessor';
import { getUserDirectoryGetUserAttributesByUserIdActionProcessor } from './getUserDirectoryGetUserAttributesByUserIdActionProcessor';
import { getUserDirectoryReadAccessTokenActionProcessor } from './getUserDirectoryReadAccessTokenActionProcessor';
import { getUserDirectoryRefreshTokenActionProcessor } from './getUserDirectoryRefreshTokenActionProcessor';
import { getUserDirectoryRespondToAuthChallengeActionProcessor } from './getUserDirectoryRespondToAuthChallengeActionProcessor';
import { getUserDirectoryRevokeRefreshTokenActionProcessor } from './getUserDirectoryRevokeRefreshTokenActionProcessor';
import { getUserDirectorySetAccessTokenActionProcessor } from './getUserDirectorySetAccessTokenActionProcessor';
import { getUserDirectorySignOutUserActionProcessor } from './getUserDirectorySignOutUserActionProcessor';
import { getUserDirectoryStartIdentityProviderSignInActionProcessor } from './getUserDirectoryStartIdentityProviderSignInActionProcessor';
import { getUserDirectoryUnsupportedActionProcessor } from './getUserDirectoryUnsupportedActionProcessor';

/** Every user directory override. Loaded by name: `defineWorkOsUserDirectories` registers it with `defineActionProcessors`. */
export const getUserDirectoryActionProcessor: ActionProcessorListResolver = async (qpqConfig, dynamicModuleLoader, baseActionProcessors) => ({
  ...(await getUserDirectoryAuthenticateUserActionProcessor(qpqConfig, dynamicModuleLoader, baseActionProcessors)),
  ...(await getUserDirectoryDecodeAccessTokenActionProcessor(qpqConfig, dynamicModuleLoader, baseActionProcessors)),
  ...(await getUserDirectoryGetUserAttributesActionProcessor(qpqConfig, dynamicModuleLoader, baseActionProcessors)),
  ...(await getUserDirectoryGetUserAttributesByUserIdActionProcessor(qpqConfig, dynamicModuleLoader, baseActionProcessors)),
  ...(await getUserDirectoryReadAccessTokenActionProcessor(qpqConfig, dynamicModuleLoader, baseActionProcessors)),
  ...(await getUserDirectoryRefreshTokenActionProcessor(qpqConfig, dynamicModuleLoader, baseActionProcessors)),
  ...(await getUserDirectoryRevokeRefreshTokenActionProcessor(qpqConfig, dynamicModuleLoader, baseActionProcessors)),
  ...(await getUserDirectorySetAccessTokenActionProcessor(qpqConfig, dynamicModuleLoader, baseActionProcessors)),
  ...(await getUserDirectorySignOutUserActionProcessor(qpqConfig, dynamicModuleLoader, baseActionProcessors)),
  ...(await getUserDirectoryAssociateSoftwareTokenActionProcessor(qpqConfig, dynamicModuleLoader, baseActionProcessors)),
  ...(await getUserDirectoryChangePasswordActionProcessor(qpqConfig, dynamicModuleLoader, baseActionProcessors)),
  ...(await getUserDirectoryConfirmForgotPasswordActionProcessor(qpqConfig, dynamicModuleLoader, baseActionProcessors)),
  ...(await getUserDirectoryForgotPasswordActionProcessor(qpqConfig, dynamicModuleLoader, baseActionProcessors)),
  ...(await getUserDirectoryRespondToAuthChallengeActionProcessor(qpqConfig, dynamicModuleLoader, baseActionProcessors)),
  ...(await getUserDirectoryCompleteIdentityProviderSignInActionProcessor(qpqConfig, dynamicModuleLoader, baseActionProcessors)),
  ...(await getUserDirectoryStartIdentityProviderSignInActionProcessor(qpqConfig, dynamicModuleLoader, baseActionProcessors)),
  ...(await getUserDirectoryUnsupportedActionProcessor(qpqConfig, dynamicModuleLoader, baseActionProcessors)),
});
