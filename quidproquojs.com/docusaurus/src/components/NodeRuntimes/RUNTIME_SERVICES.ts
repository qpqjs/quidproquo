/** A deployed qpqjs service the page asks for its runtime, and the `defineJavascriptRuntime` choice it was deployed with. */
export type RuntimeService = {
  service: string;
  setting: string;
};

/** One service per node version, plus shell, which declares none and so runs on the default. */
export const RUNTIME_SERVICES: RuntimeService[] = [
  { service: 'node24', setting: 'JavascriptRuntimeVersion.Node24' },
  { service: 'node26', setting: 'JavascriptRuntimeVersion.Node26' },
  { service: 'shell', setting: 'none (the default, Node22)' },
];
