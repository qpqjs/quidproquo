import { DynamicFunctionsActionType, FileActionType, InlineFunctionActionType, StreamActionType, UserScriptActionType } from '@qpqjs/core';
import { buildTestQpqConfig } from '@qpqjs/testing';

import { describe, expect, it } from 'vitest';

import { getCoreActionProcessor } from './getCoreActionProcessor';

describe('getCoreActionProcessor', () => {
  it('merges the js core processors with the node-specific stream, function and user-script processors', async () => {
    const processors = await getCoreActionProcessor(buildTestQpqConfig(), async () => null);

    const keys = Object.keys(processors);
    expect(keys).toContain(StreamActionType.Read);
    expect(keys).toContain(StreamActionType.Close);
    expect(keys).toContain(InlineFunctionActionType.Execute);
    expect(keys).toContain(DynamicFunctionsActionType.Execute);
    expect(keys).toContain(UserScriptActionType.ModuleTypes);
    expect(keys).toContain(FileActionType.ExtractText);
    expect(keys).toContain(FileActionType.CopyPdfPages);
    expect(keys.length).toBeGreaterThan(3);
  });
});
