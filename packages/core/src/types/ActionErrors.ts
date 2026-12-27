declare const actionErrorsSymbol: unique symbol;

/**
 * Marks an action type with the error types it can fail with. It exists only at the type level: `yield*` adds
 * every inner story's marks to the outer story's, which is how a story comes to know what it can throw.
 * `string` means the errors are not known.
 *
 * The template half makes an enum member and its string value the same error. It is wrapped in NoInfer because
 * TypeScript infers `never` from `string` against a template, which would turn unknown errors into none.
 */
export type ActionErrors<TErrorType extends string> = { readonly [actionErrorsSymbol]?: TErrorType | NoInfer<`${TErrorType}`> };

/** The error types an action type is marked with, or `string` when it carries no mark. */
export type ActionErrorType<TAction> = TAction extends { readonly [actionErrorsSymbol]?: infer TErrorType }
  ? unknown extends TErrorType
    ? string
    : `${Extract<TErrorType, string>}`
  : string;
