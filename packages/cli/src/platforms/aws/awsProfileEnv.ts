import { STSClient } from '@aws-sdk/client-sts';

/** The environment variables a resolved AWS profile is written into, so that child processes which cannot read `~/.aws` still get its credentials. */
export enum AwsProfileEnvVar {
  Profile = 'AWS_PROFILE',
  AccessKeyId = 'AWS_ACCESS_KEY_ID',
  SecretAccessKey = 'AWS_SECRET_ACCESS_KEY',
  SessionToken = 'AWS_SESSION_TOKEN',
  Region = 'AWS_REGION',
  DefaultRegion = 'AWS_DEFAULT_REGION',
}

/** Credentials and region read from a profile. */
export type AwsProfileCredentials = {
  accessKeyId: string;
  secretAccessKey: string;
  sessionToken?: string;
  region?: string;
};

/** Reads a profile's credentials and region with the AWS SDK's own resolver, so SSO, assumed-role and credential-process profiles all work. */
export const readAwsProfileCredentials = async (): Promise<AwsProfileCredentials> => {
  const client = new STSClient({});
  const credentials = await client.config.credentials();
  const region = await client.config.region().catch(() => undefined);
  return {
    accessKeyId: credentials.accessKeyId,
    secretAccessKey: credentials.secretAccessKey,
    sessionToken: credentials.sessionToken,
    region,
  };
};

/**
 * When `AWS_PROFILE` is set and no access key is, resolves the profile on this machine and writes its credentials
 * (and its region, when none is set) into `env`. Docker containers only receive plain key variables, never the
 * profile or `~/.aws`, so without this a profile is lost on the way in. Keys already in `env` always win.
 * Returns whether anything was written.
 */
export const applyAwsProfileToEnv = async (
  env: NodeJS.ProcessEnv = process.env,
  read: () => Promise<AwsProfileCredentials> = readAwsProfileCredentials,
): Promise<boolean> => {
  if (!env[AwsProfileEnvVar.Profile] || env[AwsProfileEnvVar.AccessKeyId]) {
    return false;
  }

  const credentials = await read();
  env[AwsProfileEnvVar.AccessKeyId] = credentials.accessKeyId;
  env[AwsProfileEnvVar.SecretAccessKey] = credentials.secretAccessKey;
  if (credentials.sessionToken) {
    env[AwsProfileEnvVar.SessionToken] = credentials.sessionToken;
  } else {
    delete env[AwsProfileEnvVar.SessionToken];
  }
  if (credentials.region && !env[AwsProfileEnvVar.Region] && !env[AwsProfileEnvVar.DefaultRegion]) {
    env[AwsProfileEnvVar.Region] = credentials.region;
  }
  return true;
};
