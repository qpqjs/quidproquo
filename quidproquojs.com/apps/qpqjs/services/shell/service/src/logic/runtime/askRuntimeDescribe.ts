import { AskResponse } from 'quidproquo';

import { askRuntimeGet, askRuntimeGetVersion } from '../../actions';
import { RuntimeDescription } from '../../types';

export function* askRuntimeDescribe(): AskResponse<RuntimeDescription> {
  const runtime = yield* askRuntimeGet();
  const version = yield* askRuntimeGetVersion();

  return {
    runtime: { name: runtime.name, version: version.runtime },
    engine: { name: runtime.engine, version: version.engine },
    platform: runtime.platform,
    arch: runtime.arch,
  };
}
