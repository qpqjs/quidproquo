import { QpqPlatformDriver } from '../types';
import { awsClearResources } from './clearResources';
import { awsDeployIdentity } from './deployIdentity';
import { awsGo } from './go';
import { awsGoDocker } from './goDocker';
import { awsGoDockerQuestions } from './goDockerQuestions';
import { awsPrepareDeployment } from './prepareDeployment';
import { awsPublish, awsPublishBuild, awsPublishDeploy, awsPublishUpload } from './publish';
import { awsSetupSteps } from './setup';
import { awsTeardown } from './teardown';

export const awsPlatformDriver: QpqPlatformDriver = {
  prepareDeployment: awsPrepareDeployment,

  go: awsGo,
  goDocker: awsGoDocker,
  goDockerQuestions: awsGoDockerQuestions,
  goDockerCanSplit: true,
  teardown: awsTeardown,
  clearResources: awsClearResources,
  setupSteps: awsSetupSteps,
  deployIdentity: awsDeployIdentity,

  publish: awsPublish,
  publishBuild: awsPublishBuild,
  publishUpload: awsPublishUpload,
  publishDeploy: awsPublishDeploy,
};
