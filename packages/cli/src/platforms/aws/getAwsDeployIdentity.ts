import { awsNamingUtils } from '@qpqjs/config-aws';
import { defineApplication } from '@qpqjs/core';
import { QpqAppDeployContext } from '@qpqjs/deploy-aws';

import { DeployIdentity } from '../../lib/DeployIdentity';

/**
 * What a pipeline needs to sign in to an AWS deployment: the account, the region and the ARN of
 * the GitHub Actions deploy role. All of it comes from the deployment's entry in
 * deploy.config.json and the role naming rule, so nothing is read from AWS and the app's config
 * is not loaded. The ARN is where the role will be once the bootstrap stack has created it; this
 * does not say whether it exists.
 */
export const getAwsDeployIdentity = (ctx: QpqAppDeployContext): DeployIdentity => {
  // The same application identity the bootstrap stack names the role from.
  const roleName = awsNamingUtils.getGithubDeployRoleNameFromConfig([defineApplication(ctx.name, ctx.environment, ctx.appDir, ctx.feature)]);

  return {
    'account-id': ctx.accountId,
    region: ctx.region,
    'deploy-role-arn': `arn:aws:iam::${ctx.accountId}:role/${roleName}`,
  };
};
