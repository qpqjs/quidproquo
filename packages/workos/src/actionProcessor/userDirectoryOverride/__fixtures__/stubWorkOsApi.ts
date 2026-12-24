import { vi } from 'vitest';

type StubbedResponse = { status?: number; body?: unknown };

/** Answers the WorkOS API calls a test makes, in order, and returns the mock to check what was asked. */
export const stubWorkOsApi = (...responses: StubbedResponse[]) => {
  const fetchMock = vi.fn<typeof fetch>();
  responses.forEach(({ status = 200, body }) =>
    fetchMock.mockResolvedValueOnce(new Response(body === undefined ? null : JSON.stringify(body), { status })),
  );
  vi.stubGlobal('fetch', fetchMock);

  return fetchMock;
};
