import { Nullable } from '@qpqjs/core';

import { WorkOsApiError } from './WorkOsApiError';

const WORKOS_API_URL = 'https://api.workos.com';

/** Shorter than an API gateway waits, so a slow WorkOS is reported as a timeout and not as a dropped request. */
const REQUEST_TIMEOUT_MS = 10_000;

type WorkOsErrorBody = {
  code?: string;
  error?: string;
};

const readErrorCode = async (response: Response): Promise<string | undefined> => {
  // An error body that is not JSON (a proxy's page) simply has no code to report.
  const body: Nullable<WorkOsErrorBody> = await response.json().catch(() => null);

  return body?.code ?? body?.error;
};

/** Calls the WorkOS API and answers its JSON body. Throws a `WorkOsApiError` for anything but a success. */
export const requestWorkOs = async <TResult>(
  apiKey: string,
  method: 'GET' | 'POST',
  path: string,
  body?: Record<string, string>,
): Promise<TResult> => {
  const response = await fetch(`${WORKOS_API_URL}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new WorkOsApiError(response.status, await readErrorCode(response));
  }

  const text = await response.text();

  return (text ? JSON.parse(text) : undefined) as TResult;
};
