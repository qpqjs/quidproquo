export function createErrorTypeEnumValue<TBase extends string, TError extends string>(base: TBase, error: TError): `${TBase}-${TError}` {
  return `${base}-${error}`;
}

export function createErrorEnumForAction<TBase extends string, T extends string>(base: TBase, values: T[]): { [K in T]: `${TBase}-${K}` } {
  // Null prototype so every value lands as an own property. On a plain object a key
  // like "__proto__" would hit the prototype setter and silently drop the entry.
  const errorEnum = values.reduce(
    (acc, value) => {
      acc[value] = createErrorTypeEnumValue(base, value);
      return acc;
    },
    Object.create(null) as { [K in T]: `${TBase}-${K}` },
  );

  return errorEnum;
}
