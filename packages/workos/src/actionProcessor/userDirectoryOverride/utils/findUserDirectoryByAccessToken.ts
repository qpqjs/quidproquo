import { Nullable, QPQConfig } from '@qpqjs/core';

import { getAllWorkOsUserDirectoryConfigs } from '../../../config/settings/workOsUserDirectory/logic';
import { WorkOsUserDirectoryQPQConfigSetting } from '../../../config/settings/workOsUserDirectory/types';
import { decodeWorkOsAccessTokenUnverified } from '../../../logic/utils/decodeWorkOsAccessTokenUnverified';

/**
 * For an action that only has an access token. The token is read, not checked, and only to choose the provider: a forged
 * one gets to a processor that then refuses it.
 */
export const findUserDirectoryByAccessToken = (
  { accessToken }: { accessToken: string },
  qpqConfig: QPQConfig,
): Nullable<WorkOsUserDirectoryQPQConfigSetting> => {
  const clientId = decodeWorkOsAccessTokenUnverified(accessToken)?.client_id;

  return getAllWorkOsUserDirectoryConfigs(qpqConfig).find((userDirectory) => userDirectory.clientId === clientId) ?? null;
};
