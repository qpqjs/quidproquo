import { QPQConfigSetting, QPQCoreConfigSettingType, UserDirectoryIdentityProvider } from '@qpqjs/core';

import { describe, expect, it } from 'vitest';

import { QPQWebServerConfigSettingType } from '../../QPQConfig';
import { RouteQPQWebServerConfigSetting } from '../route';
import { defineAuthSystem } from './defineAuthSystem';

const routePaths = (settings: QPQConfigSetting[]): string[] =>
  settings.filter((s) => s.configSettingType === QPQWebServerConfigSettingType.Route).map((s) => (s as RouteQPQWebServerConfigSetting).path);

describe('defineAuthSystem', () => {
  it('declares the user directory at the top level and gates the routes behind the service', () => {
    const config = defineAuthSystem('auth', 'users', { legacyPreferredUsernameEmail: false });

    expect(config[0]).toMatchObject({ configSettingType: QPQCoreConfigSettingType.userDirectory, name: 'users' });
    expect(config[1]).toMatchObject({ configSettingType: QPQCoreConfigSettingType.serviceSettings });

    const serviceSettings = config[1] as unknown as { settingsByService: Record<string, QPQConfigSetting[]> };
    expect(routePaths(serviceSettings!.settingsByService.auth!)).toContain('/login');
  });

  it('only has the identity provider routes when it lists a provider', () => {
    const pathsFor = (identityProviders?: UserDirectoryIdentityProvider[]) => {
      const config = defineAuthSystem('auth', 'users', { legacyPreferredUsernameEmail: false, identityProviders });

      return routePaths((config[1] as unknown as { settingsByService: Record<string, QPQConfigSetting[]> }).settingsByService.auth!);
    };

    expect(pathsFor().filter((path) => path.startsWith('/identityProvider'))).toEqual([]);
    expect(pathsFor([UserDirectoryIdentityProvider.Google])).toEqual(
      expect.arrayContaining(['/identityProvider/start', '/identityProvider/complete']),
    );
  });

  it('passes the email sender on to the user directory', () => {
    const config = defineAuthSystem('auth', 'users', { legacyPreferredUsernameEmail: false, emailSender: '/auth/email::send' });

    expect(config[0]).toMatchObject({ name: 'users', emailSender: '/auth/email::send' });
  });

  it('prefixes every route with the supplied base path', () => {
    const config = defineAuthSystem('auth', 'users', { legacyPreferredUsernameEmail: false, basePath: '/auth' });
    const serviceSettings = config[1] as unknown as { settingsByService: Record<string, QPQConfigSetting[]> };
    const paths = routePaths(serviceSettings!.settingsByService.auth!);

    expect(paths).toContain('/auth/login');
    expect(paths).toContain('/auth/changePassword');
    expect(paths.every((p) => p.startsWith('/auth/'))).toBe(true);
  });
});
