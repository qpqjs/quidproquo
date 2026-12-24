import { HTTPNetworkResponse, Nullable } from '@qpqjs/core';

/** Whether a request came back, and with a success status. */
export const isSuccessfulResponse = <TResult>(response: Nullable<HTTPNetworkResponse<TResult>>): response is HTTPNetworkResponse<TResult> =>
  response !== null && response.status >= 200 && response.status < 300;
