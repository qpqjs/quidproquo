import { Nullable, QPQConfig, qpqCoreUtils } from '@qpqjs/core';

import { CognitoIdentityProviderClient, ListUsersCommand } from '@aws-sdk/client-cognito-identity-provider';

import { createAwsClient } from '../createAwsClient';
import { buildCognitoUserFilter, InvalidCognitoFilterError } from './utils/buildCognitoUserFilter';

// A value that cannot be embedded in a Cognito filter cannot be anyone's
// preferred_username, so we skip the lookup and treat the input as an actual
// username (the same fallback as a no-match lookup).
const buildPreferredUsernameFilter = (preferredUsername: string): Nullable<string> => {
  try {
    return buildCognitoUserFilter('preferred_username', preferredUsername);
  } catch (error) {
    if (error instanceof InvalidCognitoFilterError) {
      return null;
    }
    throw error;
  }
};

/**
 * Resolves a login alias (preferred_username) to the real Cognito username, for a directory set to
 * legacyPreferredUsernameEmail. Falls back to the input when nothing matches, so callers can pass
 * either a preferred username or an actual username. Any other directory signs in by email, which
 * Cognito resolves itself, so the input is returned untouched and nothing is looked up.
 *
 * TODO: remove for version 1 of quidproquo, with legacyPreferredUsernameEmail.
 */
export const resolveUsernameByPreferredUsername = async (
  qpqConfig: QPQConfig,
  userDirectoryName: string,
  userPoolId: string,
  region: string,
  preferredUsername: string,
): Promise<string> => {
  if (!qpqCoreUtils.resolveUserDirectoryOrThrow(userDirectoryName, qpqConfig).legacyPreferredUsernameEmail) {
    return preferredUsername;
  }

  const filter = buildPreferredUsernameFilter(preferredUsername);
  if (!filter) {
    return preferredUsername;
  }

  const cognitoClient = createAwsClient(CognitoIdentityProviderClient, {
    region,
  });

  const response = await cognitoClient.send(
    new ListUsersCommand({
      UserPoolId: userPoolId,
      Limit: 1,
      Filter: filter,
    }),
  );

  return response.Users?.[0]?.Username || preferredUsername;
};
