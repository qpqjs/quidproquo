---
title: askCatchSome
description: Handle the errors you list and let the rest carry on to the caller.
---

# askCatchSome

Runs a story and hands the errors you list to their handlers. Any other error is thrown again unchanged. The editor suggests the error types the story can throw, and a handler for an error it can't throw does not compile.

```typescript
import { askCatchSome, askKeyValueStoreGet, askThrowError } from '@qpqjs/core';

export function* askProfile(id: string) {
  return yield* askCatchSome(askUser(id), {
    NotFound: function* () {
      return null;
    },
    [askKeyValueStoreGet.errorType.Throttled]: function* () {
      return yield* askThrowError('TryLater', 'Busy, try again');
    },
  });
}
```

`askProfile` can now fail with `TryLater` and whatever else `askUser` throws, but no longer with `NotFound` or `Throttled`.

## Signature

```typescript
function* askCatchSome<TStory extends AskResponse<any>, THandlers extends CatchSomeHandlers<AskResponseErrorType<TStory>>>(
  storyIterator: TStory,
  handlers: THandlers,
): AskResponse<TResult, TErrorType>;
```

The result and error types are worked out from the story and the handlers.

## Parameters

| Parameter | Type | Description |
| --- | --- | --- |
| `storyIterator` | `AskResponse<...>` | The story to run. |
| `handlers` | object of stories, keyed by error type | Each handler gets the `QPQError` and either returns a value in place of the result or throws. |

## Returns

The story's result, or what the handler returned.

## Errors

The story's errors that have no handler, plus anything the handlers throw.

## Notes

- A thrown JavaScript `Error` arrives as `GenericError`, so you can always add a `GenericError` handler.
- An error thrown by a handler goes to the caller. The other handlers don't see it.
- The story's error types are only known when it has no declared return type, or declares them: `AskResponse<User, 'NotFound'>`. With `AskResponse<User>` any key is accepted.

## Related

- [askCatchAll](./ask-catch-all.md): every error must have a handler.
- [askCatch](./ask-catch.md): get the outcome as a value.
- [askThrowError](../error/ask-throw-error.md)
