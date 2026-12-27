import { runStory, StoryError, throwsError } from '@qpqjs/testing';

import { describe, expect, it } from 'vitest';

import { askThrowError } from '../../actions/error/askThrowError';
import { askKeyValueStoreGet } from '../../actions/keyValueStore/askKeyValueStoreGet';
import { KeyValueStoreActionType } from '../../actions/keyValueStore/KeyValueStoreActionType';
import { AskResponse, AskResponseErrorType, ErrorTypeEnum, StoryErrorTypeOf } from '../../types';
import { askCatchAll } from './askCatchAll';
import { askRunParallel } from './askRunParallel';

type User = { name: string };

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;

/** Fails to compile when the type argument is not `true`. */
const expectType = <T extends true>(..._proof: T[]) => {};

const kvsErrors = askKeyValueStoreGet.errorType;

function* askUser(id: string) {
  const user = yield* askKeyValueStoreGet<User>('users', id);
  if (!user) {
    return yield* askThrowError(ErrorTypeEnum.NotFound, 'no such user');
  }

  return user;
}

function* askNull() {
  return null;
}

const getFails = (errorType: string) => ({ [KeyValueStoreActionType.Get]: throwsError(errorType, 'failed') });

describe('askCatchAll', () => {
  function* askUserStatus(id: string) {
    return yield* askCatchAll(askUser(id), {
      [ErrorTypeEnum.NotFound]: function* () {
        return 404 as const;
      },
      [kvsErrors.Throttled]: function* (error) {
        return yield* askThrowError(error.errorType, error.errorText, error.errorStack);
      },
      [kvsErrors.ResourceNotFound]: askNull,
      [kvsErrors.InvalidScope]: askNull,
      [kvsErrors.StoreNotFound]: askNull,
      GenericError: function* (error) {
        return `generic: ${error.errorType}`;
      },
    });
  }

  it('returns the result when nothing fails', () => {
    expect(runStory(askUserStatus('1'), { [KeyValueStoreActionType.Get]: { name: 'Ada' } })).toEqual({ name: 'Ada' });
  });

  it('returns what the matching handler returns', () => {
    expect(runStory(askUserStatus('1'), { [KeyValueStoreActionType.Get]: null })).toBe(404);
    expect(runStory(askUserStatus('1'), getFails(kvsErrors.StoreNotFound))).toBeNull();
  });

  it('lets a handler rethrow the error it was given', () => {
    expect(() => runStory(askUserStatus('1'), getFails(kvsErrors.Throttled))).toThrow(StoryError);
  });

  it('sends an error no action declared to the GenericError handler, with its own type', () => {
    expect(runStory(askUserStatus('1'), getFails('Undeclared'))).toBe('generic: Undeclared');
  });

  it('leaves only the errors the handlers throw', () => {
    expectType<Equal<StoryErrorTypeOf<typeof askUserStatus>, typeof kvsErrors.Throttled>>();
  });

  it('knows the errors of stories run in parallel', () => {
    const story = askRunParallel([askUser('1'), askThrowError('Other', 'other')]);

    expectType<Equal<AskResponseErrorType<typeof story>, StoryErrorTypeOf<typeof askUser> | 'Other'>>();
    expect(story).toBeDefined();
  });

  it('does not compile when an error has no handler', () => {
    // @ts-expect-error NotFound and the store errors have no handler
    const story = askCatchAll(askUser('1'), { GenericError: askNull });

    expect(story).toBeDefined();
  });

  it('does not compile without a GenericError handler', () => {
    // @ts-expect-error GenericError has no handler
    const story = askCatchAll(askThrowError('Other', 'other'), { Other: askNull });

    expect(story).toBeDefined();
  });

  it('does not compile for an error the story cannot throw', () => {
    const story = askCatchAll(askThrowError('Other', 'other'), {
      Other: askNull,
      GenericError: askNull,
      // @ts-expect-error the story never throws Extra
      Extra: askNull,
    });

    expect(story).toBeDefined();
  });

  it('does not compile when the errors of the story are not known', () => {
    function* askUnknown(): AskResponse<User> {
      return yield* askUser('1');
    }

    // @ts-expect-error AskResponse<User> hides what askUser throws
    const story = askCatchAll(askUnknown(), { GenericError: askNull });

    expect(story).toBeDefined();
  });
});
