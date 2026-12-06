/**
 * Any function at all. Used as a constraint, where the argument and return types are not known.
 */
// `any` on purpose: a constraint of `unknown[]` arguments rejects functions with typed parameters.
export type AnyFn = (...args: any[]) => any;
