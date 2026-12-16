import { QPQConfig } from '@qpqjs/core';

import { getStorageDriveCorsSettingsByName } from '../../../configUtils/storageDrive/getStorageDriveCorsSettingsByName';
import { DomainResolver } from '../../../domain/types/DomainResolver';
import { resolveServiceScopedCorsAllowedOrigins } from './resolveServiceScopedCorsAllowedOrigins';

/**
 * Origins allowed on a storage drive's objects. With no `defineStorageDriveCorsSettings` entry this is
 * the service-scoped default. An entry's origins are added to that default, or replace it when the
 * entry turns `includeServiceOrigins` off.
 */
export const getStorageDriveCorsAllowedOrigins = (qpqConfig: QPQConfig, storageDriveName: string, resolver?: DomainResolver): string[] => {
  const settings = getStorageDriveCorsSettingsByName(qpqConfig, storageDriveName);

  if (settings && !settings.includeServiceOrigins) {
    return settings.allowedOrigins;
  }

  const serviceOrigins = resolveServiceScopedCorsAllowedOrigins(qpqConfig, undefined, resolver);
  const allowedOrigins = [...new Set([...serviceOrigins, ...(settings?.allowedOrigins ?? [])])];

  return allowedOrigins.includes('*') ? ['*'] : allowedOrigins;
};
