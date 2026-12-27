import { runStory, StoryError, throwsError } from '@qpqjs/testing';

import { describe, expect, it } from 'vitest';

import { askThrowError } from '../../actions/error/askThrowError';
import { askFileDelete } from '../../actions/file/askFileDelete';
import { askGuidNew } from '../../actions/guid/askGuidNew';
import { GuidActionType } from '../../actions/guid/GuidActionType';
import { askKeyValueStoreGet } from '../../actions/keyValueStore/askKeyValueStoreGet';
import { KeyValueStoreActionType } from '../../actions/keyValueStore/KeyValueStoreActionType';
import { AskResponse, ErrorTypeEnum, StoryErrorTypeOf } from '../../types';
import { askCatchSome } from './askCatchSome';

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

const getFails = (errorType: string) => ({ [KeyValueStoreActionType.Get]: throwsError(errorType, 'failed') });

describe('askCatchSome', () => {
  function* askUserOrGuest(id: string) {
    return yield* askCatchSome(askUser(id), {
      [ErrorTypeEnum.NotFound]: function* () {
        return 'guest' as const;
      },
      [kvsErrors.Throttled]: function* () {
        return yield* askThrowError('TryLater', 'busy');
      },
    });
  }

  it('returns the result when nothing fails', () => {
    expect(runStory(askUserOrGuest('1'), { [KeyValueStoreActionType.Get]: { name: 'Ada' } })).toEqual({ name: 'Ada' });
  });

  it('returns what the handler returns for a listed error', () => {
    expect(runStory(askUserOrGuest('1'), { [KeyValueStoreActionType.Get]: null })).toBe('guest');
  });

  it('lets a handler throw a different error', () => {
    expect(() => runStory(askUserOrGuest('1'), getFails(kvsErrors.Throttled))).toThrow(/busy/);
  });

  it('throws an unlisted error again unchanged', () => {
    const run = () => runStory(askUserOrGuest('1'), getFails(kvsErrors.StoreNotFound));

    expect(run).toThrow(StoryError);
    expect(run).toThrow(/failed/);
  });

  it('gives the handler the whole error and runs its actions', () => {
    function* story() {
      return yield* askCatchSome(askUser('1'), {
        [ErrorTypeEnum.NotFound]: function* (error) {
          const id = yield* askGuidNew();
          return `${id}: ${error.errorText}`;
        },
      });
    }

    expect(runStory(story(), { [KeyValueStoreActionType.Get]: null, [GuidActionType.New]: 'g' })).toBe('g: no such user');
  });

  it('hands a thrown JavaScript error to the GenericError handler', () => {
    function* askBroken(): AskResponse<number, never> {
      throw new Error('boom');
    }
    function* story() {
      return yield* askCatchSome(askBroken(), {
        GenericError: function* () {
          return 'broken' as const;
        },
      });
    }

    expect(runStory(story())).toBe('broken');
  });

  it('tracks the errors that are left', () => {
    expectType<
      Equal<
        StoryErrorTypeOf<typeof askUserOrGuest>,
        typeof kvsErrors.ResourceNotFound | typeof kvsErrors.InvalidScope | typeof kvsErrors.StoreNotFound | 'TryLater'
      >
    >();
  });

  it('rejects a handler for an error the story cannot throw', () => {
    const story = askCatchSome(askUser('1'), {
      [ErrorTypeEnum.NotFound]: askGuidNew,
      // @ts-expect-error askUser never deletes a file
      [askFileDelete.errorType.InvalidScope]: askGuidNew,
    });

    expect(story).toBeDefined();
  });
});
