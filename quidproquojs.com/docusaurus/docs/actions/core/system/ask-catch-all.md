---
title: askCatchAll
description: Handle every error a story can throw, checked by the compiler.
---

# askCatchAll

Runs a story with a handler for every error it can throw. If one is missing the code does not compile, so an error added deep inside the story shows up here. A handler can return a value or throw, including the error it was given.

```typescript
import { askCatchAll, askThrowError, ErrorTypeEnum } from '@qpqjs/core';

function* askCheckAge(age: number) {
  if (age < 0) {
    return yield* askThrowError(ErrorTypeEnum.Invalid, 'Age cannot be negative');
  }
  if (age < 18) {
    return yield* askThrowError('TooYoung', 'Must be 18 or over');
  }

  return age;
}

export function* askAgeOrNull(age: number) {
  return yield* askCatchAll(askCheckAge(age), {
    TooYoung: function* () {
      return null;
    },
    // Not ours to deal with, so pass it on
    Invalid: function* (error) {
      return yield* askThrowError(error.errorType, error.errorText, error.errorStack);
    },
    GenericError: function* (error) {
      return yield* askThrowError(error.errorType, error.errorText, error.errorStack);
    },
  });
}
```

## Signature

```typescript
function* askCatchAll<TStory extends AskResponse<any>, THandlers extends CatchAllHandlers<AskResponseErrorType<TStory>>>(
  storyIterator: TStory,
  handlers: THandlers,
): AskResponse<TResult, TErrorType>;
```

The result and error types are worked out from the story and the handlers.

## Parameters

| Parameter | Type | Description |
| --- | --- | --- |
| `storyIterator` | `AskResponse<...>` | The story to run. Its error types must be known. |
| `handlers` | object of stories, keyed by error type | One for each error the story can throw, and one for `GenericError`. |

## Returns

The story's result, or what the handler returned.

## Errors

Only what the handlers throw.

## Notes

- `GenericError` is always needed. It gets thrown JavaScript errors, and any error that no action declared, so its `errorType` can be any string.
- A story declared as `AskResponse<User>` hides its errors, and `askCatchAll` refuses it. Remove the return type, or declare the errors: `AskResponse<User, 'NotFound'>`. A recursive story has to declare them.
- Stories that run code chosen at runtime, such as [askExecuteStory](./ask-execute-story.md), can fail with anything, so their errors are not known. Use [askCatch](./ask-catch.md) around those.

## Related

- [askCatchSome](./ask-catch-some.md): handle some errors and pass on the rest.
- [askCatch](./ask-catch.md): get the outcome as a value.
- [askThrowError](../error/ask-throw-error.md)
