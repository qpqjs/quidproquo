import { HTTPNetworkResponse, Nullable } from 'quidproquo';

/** One response from the static site demo, with the page id its `qpq-smoke-page` meta tag names (null when it has none). */
export type StaticSitePage = {
  response: HTTPNetworkResponse<string>;
  pageId: Nullable<string>;
};
