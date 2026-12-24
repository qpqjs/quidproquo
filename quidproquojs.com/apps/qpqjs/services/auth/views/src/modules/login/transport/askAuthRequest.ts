import { QpqjsServiceEnum } from '@qpqjs/constants';
import { askCatch, askNetworkRequest, AskResponse, HTTPMethod, HTTPNetworkResponse, Nullable } from '@qpqjs/core';
import { askWindowGetLocation, getApiUrl } from '@qpqjs/web';

type AuthRequestOptions = {
  body?: Record<string, string>;
  accessToken?: string;
};

/** Calls the auth service. Answers null when no response came back at all, and the response whatever its status otherwise. */
export function* askAuthRequest<TResult>(
  method: HTTPMethod,
  path: string,
  { body, accessToken }: AuthRequestOptions = {},
): AskResponse<Nullable<HTTPNetworkResponse<TResult>>> {
  const location = yield* askWindowGetLocation();

  const response = yield* askCatch(
    askNetworkRequest<TResult>(method, `${getApiUrl(QpqjsServiceEnum.Auth, 'api', location)}${path}`, {
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body,
    }),
  );

  return response.success ? response.result : null;
}
