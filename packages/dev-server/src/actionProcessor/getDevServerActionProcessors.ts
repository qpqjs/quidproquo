import { getAwsActionProcessors } from '@qpqjs/actionprocessor-aws';
import { getCustomActionActionProcessor } from '@qpqjs/actionprocessor-js';
import { ActionProcessorList, ActionProcessorListResolver, composeActionProcessorLayers, DynamicModuleLoader, QPQConfig } from '@qpqjs/core';

import { ResolvedDevServerConfig } from '../types';
import { getCoreActionProcessor } from './core';
import { getWebserverActionProcessor } from './webserver';

/**
 * Every processor a dev server runtime uses. `getEventActionProcessors` adds the ones for the event being
 * handled. They go in here, not on top of the result, so that the service's own processors stay last.
 */
export const getDevServerActionProcessors = (
  qpqConfig: QPQConfig,
  dynamicModuleLoader: DynamicModuleLoader,
  devServerConfig: ResolvedDevServerConfig,
  getEventActionProcessors: ActionProcessorListResolver = async () => ({}),
): Promise<ActionProcessorList> =>
  composeActionProcessorLayers(qpqConfig, dynamicModuleLoader, [
    // The aws processors first, then the local overrides (node file storage, sqlite stores, local auth) on top.
    getAwsActionProcessors,
    (config, loader) => getCoreActionProcessor(config, loader, devServerConfig),
    getWebserverActionProcessor(devServerConfig),
    getEventActionProcessors,
    // Always last, so a service's own processors can override the defaults.
    getCustomActionActionProcessor,
  ]);
