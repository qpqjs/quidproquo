import { actionResult, createActionProcessor, ProcessorFor, QPQConfig } from 'quidproquo';

import { askRuntimeGetVersion } from '../../actions';

/** `process.versions` rather than `process.version`, so the runtime version comes without its leading `v`, matching the engine's. */
const getProcessRuntimeGetVersion =
  (qpqConfig: QPQConfig): ProcessorFor<typeof askRuntimeGetVersion> =>
  async () =>
    actionResult({
      runtime: process.versions.node,
      engine: process.versions.v8,
    });

export const getRuntimeGetVersionActionProcessor = createActionProcessor(askRuntimeGetVersion, getProcessRuntimeGetVersion);
