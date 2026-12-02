import { askConfigGetParameter } from '@qpqjs/core';
import { ConfigActionType } from '@qpqjs/core';
import { askDateNow } from '@qpqjs/core';
import { DateActionType } from '@qpqjs/core';
import { askGuidNew } from '@qpqjs/core';
import { GuidActionType } from '@qpqjs/core';
import { askMathRandomNumber } from '@qpqjs/core';
import { MathActionType } from '@qpqjs/core';
import { askCatch, askThrowError, ErrorTypeEnum } from '@qpqjs/core';
import { askRunParallel } from '@qpqjs/core';
import { createContextIdentifier, createContextReader } from '@qpqjs/core';
import { ActionOf } from '@qpqjs/core';
import { AskResponse, EitherActionResult } from '@qpqjs/core';

import { describe, expect, it, vi } from 'vitest';

import { runStory, StoryError, throwsError } from './storyTesting';

describe('runStory', () => {
  it('mocks a single action with a literal value', () => {
    function* story(): AskResponse<number> {
      return yield* askMathRandomNumber();
    }

    expect(runStory(story(), { [MathActionType.RandomNumber]: 0.42 })).toBe(0.42);
  });

  it('mocks each action in a sequence and threads results through the story', () => {
    function* story(): AskResponse<string> {
      const random = yield* askMathRandomNumber();
      const guid = yield* askGuidNew();
      return `${random}-${guid}`;
    }

    const result = runStory(story(), {
      [MathActionType.RandomNumber]: 0.5,
      [GuidActionType.New]: 'abc',
    });

    expect(result).toBe('0.5-abc');
  });

  it('re-invokes a function mock on each matching action, so it can be stateful', () => {
    function* story(): AskResponse<number> {
      const a = yield* askMathRandomNumber();
      const b = yield* askMathRandomNumber();
      return a + b;
    }

    let call = 0;
    expect(runStory(story(), { [MathActionType.RandomNumber]: () => (call += 10) })).toBe(30);
  });

  it('passes the yielded action to a function mock so it can vary by payload', () => {
    function* story(): AskResponse<string> {
      return yield* askConfigGetParameter('db/host');
    }

    const result = runStory(story(), {
      [ConfigActionType.GetParameter]: (action: ActionOf<typeof askConfigGetParameter>) => `value-for-${action.payload.parameterName}`,
    });

    expect(result).toBe('value-for-db/host');
  });

  it('answers actions run in parallel (batches) by type', () => {
    function* story(): AskResponse<[number, string]> {
      return yield* askRunParallel([askMathRandomNumber(), askDateNow()]);
    }

    expect(
      runStory(story(), {
        [MathActionType.RandomNumber]: 0.1,
        [DateActionType.Now]: 'today',
      }),
    ).toEqual([0.1, 'today']);
  });

  it('resolves unprovided context reads run in parallel to their defaults, as it does a lone one', () => {
    const colourContext = createContextIdentifier<string>('qpq-test-colour', 'grey');
    const askColourRead = createContextReader(colourContext);

    function* story(): AskResponse<[string, string]> {
      return yield* askRunParallel([askColourRead(), askColourRead()]);
    }

    expect(runStory(story())).toEqual(['grey', 'grey']);
  });

  it('answers a throw caught inside a parallel story to that story alone', () => {
    function* askCaught(label: string) {
      const tried = yield* askCatch(askThrowError(ErrorTypeEnum.NotFound, `no ${label}`));

      return tried.success ? 'found' : tried.error.errorText;
    }

    function* story() {
      return yield* askRunParallel([askCaught('first'), askCaught('second')]);
    }

    expect(runStory(story())).toEqual(['no first', 'no second']);
  });

  it('fails the run on a throw in a parallel story that nothing catches', () => {
    function* askCaught() {
      const tried = yield* askCatch(askThrowError(ErrorTypeEnum.NotFound, 'caught'));

      return tried.success;
    }

    function* story() {
      return yield* askRunParallel([askCaught(), askThrowError(ErrorTypeEnum.Invalid, 'nobody caught this')]);
    }

    expect(() => runStory(story())).toThrow(/nobody caught this/);
  });

  it('still reports an unmocked action that shares a batch with a context read', () => {
    const colourContext = createContextIdentifier<string>('qpq-test-colour', 'grey');
    const askColourRead = createContextReader(colourContext);

    function* story(): AskResponse<[string, number]> {
      return yield* askRunParallel([askColourRead(), askMathRandomNumber()]);
    }

    expect(() => runStory(story())).toThrow(/Unmocked action\(s\) in batch: @quidproquo-core\/Math\/RandomNumber/);
  });

  it('wraps mocked values for askCatch automatically', () => {
    function* story(): AskResponse<EitherActionResult<number>> {
      return yield* askCatch(askMathRandomNumber());
    }

    expect(runStory(story(), { [MathActionType.RandomNumber]: 0.9 })).toEqual({ success: true, result: 0.9 });
  });

  it('surfaces an uncaught throwsError as a thrown StoryError', () => {
    function* story(): AskResponse<number> {
      return yield* askMathRandomNumber();
    }

    expect(() => runStory(story(), { [MathActionType.RandomNumber]: throwsError('Boom', 'kaboom') })).toThrow(StoryError);
  });

  it('surfaces a caught throwsError as a failed result under askCatch', () => {
    function* story(): AskResponse<EitherActionResult<number>> {
      return yield* askCatch(askMathRandomNumber());
    }

    const result = runStory(story(), { [MathActionType.RandomNumber]: throwsError('Boom', 'kaboom') });

    expect(result).toEqual({ success: false, error: { errorType: 'Boom', errorText: 'kaboom', errorStack: undefined } });
  });

  it('a wildcard mock answers any action', () => {
    function* story(): AskResponse<[number, number]> {
      const a = yield* askMathRandomNumber();
      const b = yield* askMathRandomNumber();
      return [a, b];
    }

    expect(runStory(story(), { '*': 7 })).toEqual([7, 7]);
  });

  it('throws a helpful error when an action is left unmocked', () => {
    function* story(): AskResponse<string> {
      return yield* askDateNow();
    }

    expect(() => runStory(story())).toThrow(/Unmocked action.*Date\/Now/);
  });

  it('mocks double as spies via vi.fn', () => {
    function* story(): AskResponse<void> {
      yield* askGuidNew();
    }

    const guid = vi.fn(() => 'spy-guid');
    runStory(story(), { [GuidActionType.New]: guid });

    expect(guid).toHaveBeenCalledWith({ type: GuidActionType.New });
  });
});
