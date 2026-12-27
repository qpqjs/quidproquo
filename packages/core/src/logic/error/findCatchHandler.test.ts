import { describe, expect, it } from 'vitest';

import { askThrowError } from '../../actions/error/askThrowError';
import { findCatchHandler } from './findCatchHandler';

describe('findCatchHandler', () => {
  function* askRethrow() {
    return yield* askThrowError('Again', 'again');
  }

  it('finds the handler for an error type', () => {
    expect(findCatchHandler({ NotFound: askRethrow }, 'NotFound')).toBe(askRethrow);
  });

  it('finds nothing for an unlisted error type', () => {
    expect(findCatchHandler({ NotFound: askRethrow }, 'Conflict')).toBeUndefined();
  });

  it('ignores inherited members, so an error type called "constructor" is not a handler', () => {
    expect(findCatchHandler({}, 'constructor')).toBeUndefined();
  });
});
