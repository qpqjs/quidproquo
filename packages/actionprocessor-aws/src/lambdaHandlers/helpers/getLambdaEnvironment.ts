import { QpqFunctionRuntime } from '@qpqjs/core';

import { LambdaRuntimeConfig } from '../../runtimeConfig/LambdaRuntimeConfig';
import { LambdaEnvironment } from './LambdaEnvironment';

const NO_RUNTIME = '"/::"';

/** Reads the lambda's settings out of process.env. Handlers call this once and pass the values down, so nothing else reads process.env. */
export const getLambdaEnvironment = (): LambdaEnvironment => ({
  userDirectoryName: process.env.userDirectoryName,
  customSenderKeyArn: process.env.customSenderKeyArn,
  deployEventConfigName: process.env.deployEventConfigName,
  queueName: process.env.queueName,
  storageDriveName: process.env.storageDriveName,
  websocketApiName: process.env.websocketApiName,
  keyValueStoreName: process.env.keyValueStoreName,
  lambdaRuntimeConfig: JSON.parse(process.env.lambdaRuntimeConfig || '{}') as LambdaRuntimeConfig,
  storageDriveRuntime: JSON.parse(process.env.storageDriveEntry || NO_RUNTIME) as QpqFunctionRuntime,
  kvsStream: {
    runtime: JSON.parse(process.env.kvsStreamEntry || NO_RUNTIME) as QpqFunctionRuntime,
    coalesceByPartitionKey: process.env.kvsStreamCoalesceByPartitionKey === 'true',
    partitionKey: process.env.kvsStreamPartitionKey || '',
  },
});
