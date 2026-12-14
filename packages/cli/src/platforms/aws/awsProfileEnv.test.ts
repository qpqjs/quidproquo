import { describe, expect, it } from 'vitest';

import { applyAwsProfileToEnv, AwsProfileCredentials } from './awsProfileEnv';

const profileCredentials: AwsProfileCredentials = {
  accessKeyId: 'AKIAPROFILE',
  secretAccessKey: 'profile-secret',
  sessionToken: 'profile-token',
  region: 'eu-west-1',
};

const readProfile = async () => profileCredentials;

describe('applyAwsProfileToEnv', () => {
  it("writes a profile's credentials and region into the environment", async () => {
    const env: NodeJS.ProcessEnv = { AWS_PROFILE: 'dev' };
    expect(await applyAwsProfileToEnv(env, readProfile)).toBe(true);
    expect(env).toEqual({
      AWS_PROFILE: 'dev',
      AWS_ACCESS_KEY_ID: 'AKIAPROFILE',
      AWS_SECRET_ACCESS_KEY: 'profile-secret',
      AWS_SESSION_TOKEN: 'profile-token',
      AWS_REGION: 'eu-west-1',
    });
  });

  it('keeps a region that is already set', async () => {
    const env: NodeJS.ProcessEnv = { AWS_PROFILE: 'dev', AWS_DEFAULT_REGION: 'us-east-1' };
    await applyAwsProfileToEnv(env, readProfile);
    expect(env.AWS_REGION).toBeUndefined();
    expect(env.AWS_DEFAULT_REGION).toBe('us-east-1');
  });

  it('leaves keys that are already set alone', async () => {
    const env: NodeJS.ProcessEnv = { AWS_PROFILE: 'dev', AWS_ACCESS_KEY_ID: 'AKIAEXISTING' };
    expect(await applyAwsProfileToEnv(env, readProfile)).toBe(false);
    expect(env).toEqual({ AWS_PROFILE: 'dev', AWS_ACCESS_KEY_ID: 'AKIAEXISTING' });
  });

  it('does nothing without a profile', async () => {
    const env: NodeJS.ProcessEnv = {};
    expect(await applyAwsProfileToEnv(env, readProfile)).toBe(false);
    expect(env).toEqual({});
  });
});
