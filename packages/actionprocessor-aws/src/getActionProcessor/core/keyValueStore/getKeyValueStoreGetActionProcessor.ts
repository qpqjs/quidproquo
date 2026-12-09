import { awsNamingUtils, qpqConfigAwsUtils } from '@qpqjs/config-aws';
import {
  actionResult,
  actionResultError,
  actionResultErrorFromCaughtError,
  askKeyValueStoreGetBase,
  createActionProcessor,
  ProcessorFor,
  QPQConfig,
  resolveKvsStoreConfigOrThrow,
  transientErrorMap,
} from '@qpqjs/core';

import { getItem } from '../../../logic/dynamo';
import { getScopedKvsTranslatorOrThrow } from '../../../logic/dynamo/scope';

const getProcessKeyValueStoreGet = (qpqConfig: QPQConfig): ProcessorFor<typeof askKeyValueStoreGetBase> => {
  return async ({ keyValueStoreName, key, options }) => {
    const dynamoTableName = awsNamingUtils.getKvsDynamoTableNameFromConfig(keyValueStoreName, qpqConfig, 'kvs');
    const region = qpqConfigAwsUtils.getApplicationModuleDeployRegion(qpqConfig);

    try {
      const storeConfig = resolveKvsStoreConfigOrThrow(qpqConfig, keyValueStoreName);
      const scoped = getScopedKvsTranslatorOrThrow(qpqConfig, keyValueStoreName, options?.scope);

      const result = await getItem(
        dynamoTableName,
        region,
        storeConfig.partitionKey.key,
        scoped.key(key),
        undefined,
        undefined,
        options?.consistentRead,
      );

      return actionResult(scoped.strip(result));
    } catch (error: unknown) {
      return actionResultErrorFromCaughtError(error, {
        ...transientErrorMap(),
        InternalServerError: () => actionResultError(askKeyValueStoreGetBase.errorType.Throttled, 'KVS Service Unavailable'),
        ResourceNotFoundException: () => actionResultError(askKeyValueStoreGetBase.errorType.ResourceNotFound, 'KVS Resource Not Found'),
        InvalidScopeError: (error) => actionResultError(askKeyValueStoreGetBase.errorType.InvalidScope, error.message),
        KvsStoreNotFoundError: (error) => actionResultError(askKeyValueStoreGetBase.errorType.StoreNotFound, error.message),
      });
    }
  };
};

export const getKeyValueStoreGetActionProcessor = createActionProcessor(askKeyValueStoreGetBase, getProcessKeyValueStoreGet);
