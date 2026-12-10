import { describe, expect, it } from 'vitest';

import { getAwsDeployIdentity } from './getAwsDeployIdentity';

const ctx = {
  appName: 'my-app',
  appDir: '/workspace/apps/my-app',
  deploymentName: 'development',
  name: 'my-app',
  environment: 'development',
  settings: {},
  accountId: '123456789012',
  region: 'eu-west-1',
};

describe('getAwsDeployIdentity', () => {
  it('gives the account, the region and the deploy role ARN', () => {
    expect(getAwsDeployIdentity(ctx)).toEqual({
      'account-id': '123456789012',
      region: 'eu-west-1',
      'deploy-role-arn': 'arn:aws:iam::123456789012:role/github-actions-deploy-my-app-development',
    });
  });

  it('names the role from the deployment name, not the app folder', () => {
    expect(getAwsDeployIdentity({ ...ctx, name: 'other-name' })['deploy-role-arn']).toBe(
      'arn:aws:iam::123456789012:role/github-actions-deploy-other-name-development',
    );
  });

  it('includes the feature in the role name', () => {
    expect(getAwsDeployIdentity({ ...ctx, feature: 'trial' })['deploy-role-arn']).toContain('github-actions-deploy-my-app-development-trial');
  });
});
