/** The public `/runtime` response: which runtime and engine the lambda runs, at which versions. */
export type RuntimeDescription = {
  runtime: { name: string; version: string };
  engine: { name: string; version: string };
  platform: string;
  arch: string;
};
