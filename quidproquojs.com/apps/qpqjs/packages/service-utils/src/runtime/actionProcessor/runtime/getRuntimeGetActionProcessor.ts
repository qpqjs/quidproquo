import { actionResult, createActionProcessor, ProcessorFor, QPQConfig } from 'quidproquo';

import { askRuntimeGet } from '../../actions';

/** Reads the live process on every call, so the answer is whatever the function is actually running on. */
const getProcessRuntimeGet =
  (qpqConfig: QPQConfig): ProcessorFor<typeof askRuntimeGet> =>
  async () =>
    actionResult({
      name: process.release.name,
      engine: process.versions.v8 ? 'v8' : 'unknown',
      platform: process.platform,
      arch: process.arch,
    });

export const getRuntimeGetActionProcessor = createActionProcessor(askRuntimeGet, getProcessRuntimeGet);
