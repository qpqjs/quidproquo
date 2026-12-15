import { describe, expect, it } from 'vitest';

import { formatCommandLine } from './formatCommandLine';
import { setCommandLineArg } from './setCommandLineArg';

describe('formatCommandLine', () => {
  it('writes the command then each flag in order', () => {
    expect(
      formatCommandLine({
        commandName: 'go:docker',
        args: [{ flag: '--app', value: 'demo' }, { flag: '--services', value: 'shell,admin' }, { flag: '--build-only' }],
      }),
    ).toBe('qpq go:docker --app demo --services shell,admin --build-only');
  });

  it('quotes a value the shell would split or expand', () => {
    expect(formatCommandLine({ commandName: 'go', args: [{ flag: '--app', value: "my app's" }] })).toBe(`qpq go --app 'my app'\\''s'`);
    expect(formatCommandLine({ commandName: 'go', args: [{ flag: '--app', value: '' }] })).toBe(`qpq go --app ''`);
  });
});

describe('setCommandLineArg', () => {
  it('keeps a flag in its place when it is set again', () => {
    const line = setCommandLineArg(
      setCommandLineArg({ commandName: 'go', args: [] }, { flag: '--app', value: 'a' }),
      { flag: '--deployment', value: 'dev' },
    );

    expect(setCommandLineArg(line, { flag: '--app', value: 'b' }).args).toEqual([
      { flag: '--app', value: 'b' },
      { flag: '--deployment', value: 'dev' },
    ]);
  });
});
