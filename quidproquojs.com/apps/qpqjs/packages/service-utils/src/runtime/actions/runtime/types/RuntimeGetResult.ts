/** What the function is running on: the runtime (`node`), its JS engine (`v8`), and the OS and CPU it was started on. */
export type RuntimeGetResult = {
  name: string;
  engine: string;
  platform: string;
  arch: string;
};
