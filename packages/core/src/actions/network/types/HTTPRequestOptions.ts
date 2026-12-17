import { ResponseType } from './ResponseType';

export type HTTPRequestOptions<T> = {
  basePath?: string;
  params?: Record<string, string>;
  headers?: Record<string, string>;
  body?: T;
  responseType?: ResponseType;

  /** Follow a redirect to its target (the default), or with `false` return the 3xx response itself, `location` header and all. */
  followRedirects?: boolean;
};
