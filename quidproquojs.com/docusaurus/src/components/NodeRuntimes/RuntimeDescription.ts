/** What a qpqjs service's `GET /v1/runtime` returns (defineRuntimeRoute in the app's service-utils). */
export type RuntimeDescription = {
  runtime: { name: string; version: string };
  engine: { name: string; version: string };
  platform: string;
  arch: string;
};
