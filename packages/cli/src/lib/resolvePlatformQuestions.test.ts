import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { PlatformQuestion } from '../platforms/types';
import { createCommandWizard } from './commandWizard';
import { resolvePlatformQuestions } from './resolvePlatformQuestions';

const QUESTION: PlatformQuestion = {
  key: 'maxThings',
  flag: '--max-things',
  envVar: 'TEST_MAX_THINGS',
  message: 'Most things',
  defaultValue: 'auto',
  validate: (value) => (value === 'auto' || /^[1-9][0-9]*$/.test(value) ? true : 'a number or auto'),
};

/** A plain services deploy in full mode, enough for questions with no `when`. */
const CONTEXT = { plan: { kind: 'cancelled' as const }, mode: 'full' as const };

describe('resolvePlatformQuestions (headless)', () => {
  const tty = { stdin: process.stdin.isTTY, stdout: process.stdout.isTTY };

  beforeEach(() => {
    process.stdin.isTTY = false as true;
    process.stdout.isTTY = false as true;
    delete process.env.TEST_MAX_THINGS;
  });
  afterEach(() => {
    process.stdin.isTTY = tty.stdin as true;
    process.stdout.isTTY = tty.stdout as true;
    delete process.env.TEST_MAX_THINGS;
  });

  it('takes the flag over the env var, and records it', async () => {
    process.env.TEST_MAX_THINGS = '2';
    const wizard = createCommandWizard('go:docker');

    expect(await resolvePlatformQuestions([QUESTION], ['--max-things', '4'], wizard, CONTEXT)).toEqual({ maxThings: '4' });
    expect(wizard.getLine().args).toEqual([{ flag: '--max-things', value: '4' }]);
  });

  it('reads the env var when there is no flag, and prints it as a flag', async () => {
    process.env.TEST_MAX_THINGS = '2';
    const wizard = createCommandWizard('go:docker');

    expect(await resolvePlatformQuestions([QUESTION], [], wizard, CONTEXT)).toEqual({ maxThings: '2' });
    expect(wizard.getLine().args).toEqual([{ flag: '--max-things', value: '2' }]);
  });

  it('uses the default, and still records it so the printed command shows it', async () => {
    const wizard = createCommandWizard('go:docker');

    expect(await resolvePlatformQuestions([QUESTION], [], wizard, CONTEXT)).toEqual({ maxThings: 'auto' });
    expect(wizard.getLine().args).toEqual([{ flag: '--max-things', value: 'auto' }]);
  });

  it('refuses a bad value', async () => {
    await expect(resolvePlatformQuestions([QUESTION], ['--max-things', '0'], createCommandWizard('go:docker'), CONTEXT)).rejects.toThrow('--max-things: a number or auto');
  });

  it('skips a question that does not apply, and refuses its flag there', async () => {
    const onlyFromBuild: PlatformQuestion = { ...QUESTION, when: ({ mode }) => mode === 'from-build', whenText: 'only with --from-build' };

    expect(await resolvePlatformQuestions([onlyFromBuild], [], createCommandWizard('go:docker'), CONTEXT)).toEqual({});
    await expect(resolvePlatformQuestions([onlyFromBuild], ['--max-things', '2'], createCommandWizard('go:docker'), CONTEXT)).rejects.toThrow(
      '--max-things does not apply here: only with --from-build.',
    );
  });
});
