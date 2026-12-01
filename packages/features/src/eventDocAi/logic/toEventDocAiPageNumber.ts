/** A page number as a model sent it, which may be a number or the text of one. Anything else is not a number. */
export const toEventDocAiPageNumber = (value: unknown): number =>
  Math.floor(typeof value === 'string' ? Number(value) : typeof value === 'number' ? value : NaN);
