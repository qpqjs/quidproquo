type FetchMock = { mock: { calls: Parameters<typeof fetch>[] } };

/** The method, url and parsed body of one call a test made to the WorkOS API. */
export const getWorkOsRequest = (fetchMock: FetchMock, index = 0) => {
  const [url, init] = fetchMock.mock.calls[index]!;

  return { method: init?.method, url: String(url), headers: init?.headers, body: init?.body ? JSON.parse(String(init.body)) : undefined };
};
