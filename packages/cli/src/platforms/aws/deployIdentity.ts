import { getQpqAppDeployContext } from '@qpqjs/deploy-aws';

import { DeployIdentity } from '../../lib/DeployIdentity';
import { getRoot } from '../../lib/discovery';
import { getAwsDeployIdentity } from './getAwsDeployIdentity';

/** `qpq deploy:identity` for an AWS deployment: reads its entry in deploy.config.json and derives the sign-in values. */
export const awsDeployIdentity = async (appName: string, deploymentName: string): Promise<DeployIdentity> =>
  getAwsDeployIdentity(getQpqAppDeployContext(getRoot(), appName, deploymentName));
