import { actionResult, askUserDirectoryStartIdentityProviderSignIn } from '@qpqjs/core';

import { startIdentityProviderSignIn } from '../../logic/startIdentityProviderSignIn';
import { WorkOsProcessor } from './types';
import { createWorkOsActionProcessor, findUserDirectoryByName } from './utils';

const processStart: WorkOsProcessor<typeof askUserDirectoryStartIdentityProviderSignIn> = async (
  { identityProvider, redirectUri },
  { userDirectory },
) => actionResult(startIdentityProviderSignIn(userDirectory.clientId, identityProvider, redirectUri));

export const getUserDirectoryStartIdentityProviderSignInActionProcessor = createWorkOsActionProcessor(
  askUserDirectoryStartIdentityProviderSignIn,
  findUserDirectoryByName,
  processStart,
);
