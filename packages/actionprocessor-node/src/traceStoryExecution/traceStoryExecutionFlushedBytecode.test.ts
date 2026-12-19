import { actionResult } from '@qpqjs/core';
import { buildStoryResult } from '@qpqjs/testing';

import * as fs from 'fs';
import { createRequire } from 'module';
import * as os from 'os';
import * as path from 'path';
import * as v8 from 'v8';
import { afterAll, describe, expect, it } from 'vitest';
import * as vm from 'vm';

import { traceStoryExecution } from './traceStoryExecution';

/**
 * V8 flags are process-wide, so this test has a file (and so a forked process) of its own.
 * --stress-flush-code drops the bytecode of every function on each full GC, which is
 * what a long-lived process does to a story loaded a while before it is traced.
 */
v8.setFlagsFromString('--expose-gc');
v8.setFlagsFromString('--flush-bytecode');
v8.setFlagsFromString('--stress-flush-code');
const collectGarbage: () => void = vm.runInNewContext('gc');

const fixtureDirectory = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'qpq-trace-flush-test-')));
const fixtureRequire = createRequire(path.join(fixtureDirectory, 'index.js'));

afterAll(() => {
  fs.rmSync(fixtureDirectory, { recursive: true, force: true });
});

const storySource = `
const addOne = (value) => {
  const added = value + 1;
  return added;
};

function* askAddTax(amount) {
  const rate = yield { type: 'Tax::GetRate' };
  const total = addOne(amount) * (1 + rate);
  return total;
}
module.exports = { askAddTax };
`;

describe('traceStoryExecution with flushed bytecode', () => {
  it('traces a story whose module code V8 has flushed since it loaded', async () => {
    const storyPath = path.join(fixtureDirectory, 'addTax.js');
    fs.writeFileSync(storyPath, storySource);
    const story = fixtureRequire(storyPath).askAddTax;

    for (let collection = 0; collection < 5; collection += 1) {
      collectGarbage();
    }

    const storyResult = buildStoryResult({ input: [99], history: [{ res: actionResult(0.5) }] as any, correlation: 'corr-flush-1' });
    const { trace } = await traceStoryExecution(storyResult, story);

    expect(trace.stats?.breakpoints).toBeGreaterThan(0);
    expect(trace.steps.some((step) => step.locals.added?.preview === '100')).toBe(true);
    expect(trace.steps.some((step) => step.locals.total?.preview === '150')).toBe(true);
  });
});
