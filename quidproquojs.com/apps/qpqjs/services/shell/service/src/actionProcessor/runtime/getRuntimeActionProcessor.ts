import { ActionProcessorList, ActionProcessorListResolver, DynamicModuleLoader, QPQConfig } from 'quidproquo';

import { getRuntimeGetActionProcessor } from './getRuntimeGetActionProcessor';
import { getRuntimeGetVersionActionProcessor } from './getRuntimeGetVersionActionProcessor';

/** Registered for the whole shell service through defineActionProcessors in infrastructure.ts. */
export const getRuntimeActionProcessor: ActionProcessorListResolver = async (
  qpqConfig: QPQConfig,
  dynamicModuleLoader: DynamicModuleLoader,
): Promise<ActionProcessorList> => ({
  ...(await getRuntimeGetActionProcessor(qpqConfig, dynamicModuleLoader)),
  ...(await getRuntimeGetVersionActionProcessor(qpqConfig, dynamicModuleLoader)),
});
