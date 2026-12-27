import { CatchHandler } from '../../types/CatchHandlers';

/** The handler registered for an error type, if there is one. Only the object's own keys count, never inherited ones. */
export const findCatchHandler = (handlers: object, errorType: string): CatchHandler | undefined =>
  Object.prototype.hasOwnProperty.call(handlers, errorType) ? (handlers as Record<string, CatchHandler>)[errorType] : undefined;
