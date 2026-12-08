import { awsNamingUtils } from '@qpqjs/config-aws';
// Host-side `cdk deploy` helpers. No cdk.json anywhere: the CDK app command is
// passed via --app and runs @qpqjs/deploy-aws's generic workspace app
// (bin/qpq-cdk-app.js) under ts-node hooks. The child inherits the primed
// deployment env (DEPLOY_APP_NAME / DEPLOY_NAME and everything resolveDeployment
// set); only the per-invocation service is added here.
import { getCdkOutPath, QpqDeployEnvVar } from '@qpqjs/core';
import { qpqDeployAwsUtils } from '@qpqjs/deploy-aws';

import path from 'path';

import { createOutput } from '../../lib/createOutput';
import { getRoot } from '../../lib/discovery';
import { getAppPrefix, loadFirstServiceQpqConfig } from '../../lib/qpqConfigs';
import { runCommand } from '../../lib/runCommand';
import { logTimeEnd, logTimeStart } from '../../lib/timing';
import { getCdkAppCommand } from './cdkApp';
import { getDeployEnv } from './getDeployEnv';

const out = createOutput('aws:stacks');

export const deployStack = async (stackName: string, env: Record<string, string> = {}): Promise<void> => {
  logTimeStart(stackName);
  await runCommand(
    'npx',
    ['cdk', 'deploy', stackName, '--require-approval', 'never', '--app', `'${getCdkAppCommand()}'`, '--output', getCdkOutPath(getRoot())],
    {
      cwd: getRoot(),
      env,
    },
  );
  logTimeEnd(stackName);
};

export const deployServiceStack = (serviceName: string, stackName: string, appName: string): Promise<void> =>
  deployStack(stackName, getDeployEnv(appName, serviceName));

// `cdk destroy` still synths the app to find the stack, so it runs the same
// generic workspace app with the same DEPLOY_* env as deploys, meaning the
// service bundles under dist/ must exist for asset resolution to succeed.
const destroyStack = async (stackName: string, env: Record<string, string> = {}): Promise<void> => {
  logTimeStart(stackName);
  await runCommand('npx', ['cdk', 'destroy', stackName, '--force', '--app', `'${getCdkAppCommand()}'`, '--output', getCdkOutPath(getRoot())], {
    cwd: getRoot(),
    env,
  });
  logTimeEnd(stackName);
};

export const destroyServiceStack = (serviceName: string, stackName: string, appName: string): Promise<void> =>
  destroyStack(stackName, getDeployEnv(appName, serviceName));

export const deployDomainStack = async (appName: string): Promise<void> => {
  const qpqConfig = loadFirstServiceQpqConfig(appName);
  const stackName = qpqDeployAwsUtils.getDomainStackName(qpqConfig);
  out.log('Deploy Domain: ', stackName);
  await deployStack(stackName, getDeployEnv(appName));
};

// Account-level guardrails stack - statically named (one per AWS account,
// app-agnostic), so no config load is needed to know the name. Callers decide
// whether an actor deploy should include it (bootstrap skips it; the explicit
// 'account' menu option always deploys).
export const deployAccountStack = async (appName: string): Promise<void> => {
  const stackName = qpqDeployAwsUtils.getAccountStackName();
  out.log('Deploy Account: ', stackName);
  await deployStack(stackName, getDeployEnv(appName));
};

export const deployBootstrapStack = async (appName: string): Promise<void> => {
  const appPrefix = getAppPrefix(appName);
  const environment = process.env[QpqDeployEnvVar.environment];
  const feature = process.env[QpqDeployEnvVar.featureName];
  const stackName = awsNamingUtils.getAppStackName(appPrefix, environment ?? '', 'bs', feature);
  out.log('Deploy Bootstrap: ', stackName);
  await deployStack(stackName, getDeployEnv(appName));
};

/**
 * The two app-wide stacks every service builds on, in the order `qpq setup` runs them: the domain
 * stack (certificates and api domains), then the bootstrap stack (network, firewall and other
 * shared resources). A full deploy runs this ahead of the services. The account stack is left out
 * on purpose: it is one per account, not per app, and is only deployed by asking for it.
 */
export const deployDomainAndBootstrapStacks = async (appName: string): Promise<void> => {
  await deployDomainStack(appName);
  await deployBootstrapStack(appName);
};
