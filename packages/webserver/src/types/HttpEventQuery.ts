/**
 * The parsed query string of a request: a key seen once is a string, a key repeated is a
 * string[]. Every runtime converts its own query representation into this one shape, so a
 * story reads the query the same way wherever it runs.
 */
export type HttpEventQuery = { [key: string]: undefined | string | string[] };
