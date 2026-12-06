import { AnyFn } from './AnyFn';

/**
 * The keys of TProps whose value is a function, optional ones included.
 */
export type HandlerKeys<TProps> = {
  [TKey in keyof TProps]-?: NonNullable<TProps[TKey]> extends AnyFn ? TKey : never;
}[keyof TProps];
