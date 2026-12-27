import { AskResponseErrorType } from './AskResponseErrorType';
import { ErrorTypeEnum, QPQError } from './ErrorTypeEnum';
import { AskResponse, AskResponseReturnType } from './StorySession';

/** The story that deals with one caught error: return a value in its place, or throw. */
// any: a handler may return whatever its story needs
export type CatchHandler<TErrorType extends string = string> = (error: QPQError<TErrorType>) => AskResponse<any>;

type GenericErrorType = `${ErrorTypeEnum.GenericError}`;

/** Shown as the missing handler when a story's errors are not known, because the compiler prints it. */
type ErrorsNotKnown =
  'The errors of this story are not known: remove its AskResponse<T> return type, or declare them with AskResponse<T, TErrorType>';

/** `string` and template patterns cannot be listed, so a Record over them asks for no key at all. */
type OpenErrorType<TErrorType extends string> = TErrorType extends string
  ? Record<never, never> extends Record<TErrorType, unknown>
    ? TErrorType
    : never
  : never;

type CatchAllErrorType<TErrorType extends string> = GenericErrorType | ([OpenErrorType<TErrorType>] extends [never] ? TErrorType : ErrorsNotKnown);

/** Handlers for any of the errors a story can fail with. A thrown JavaScript error arrives as `GenericError`. */
export type CatchSomeHandlers<TErrorType extends string> = {
  [K in TErrorType | GenericErrorType]?: CatchHandler<K>;
};

/**
 * A handler for every error a story can fail with. `GenericError` is always needed, and its error can carry
 * any type: it also receives the errors that no action declared. Nothing satisfies it when the errors are not known.
 */
export type CatchAllHandlers<TErrorType extends string> = {
  [K in CatchAllErrorType<TErrorType>]: K extends ErrorsNotKnown ? never : CatchHandler<K extends GenericErrorType ? string : K>;
};

/** Refuses a handler for an error the story cannot throw. TypeScript does not check a generic argument for extra keys itself. */
export type NoOtherHandlers<THandlers, TAllowedHandlers> = {
  [K in keyof THandlers]: K extends keyof TAllowedHandlers ? unknown : never;
};

/** The error types a set of handlers deals with. An enum key counts as its string value. */
export type CatchHandlersHandledType<THandlers> = `${keyof THandlers & string}`;

type HandlerResponse<THandlers> = {
  [K in keyof THandlers]: NonNullable<THandlers[K]> extends (...args: any[]) => infer TResponse ? Extract<TResponse, AskResponse<any>> : never;
}[keyof THandlers];

/** What a set of handlers can return between them. */
export type CatchHandlersReturnType<THandlers> = AskResponseReturnType<NonNullable<HandlerResponse<THandlers>>>;

/** What a set of handlers can throw between them. */
export type CatchHandlersErrorType<THandlers> = AskResponseErrorType<NonNullable<HandlerResponse<THandlers>>>;
