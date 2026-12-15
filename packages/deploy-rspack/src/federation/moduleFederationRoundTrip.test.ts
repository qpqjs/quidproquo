import * as fs from 'fs';
import { createRequire } from 'module';
import * as os from 'os';
import * as path from 'path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ModuleFederationPlugin } from '@module-federation/enhanced/rspack';
import { init, loadRemote, registerRemotes } from '@module-federation/enhanced/runtime';
import { rspack } from '@rspack/core';

/** Container name the test remote is built under. */
const CONTAINER_NAME = 'qpq_round_trip_remote';

/** Builds the test remote with rspack and resolves once the build has finished. */
const buildRemote = (sourceDirectory: string, outputDirectory: string): Promise<void> =>
  new Promise((resolve, reject) => {
    const compiler = rspack({
      context: sourceDirectory,
      entry: {},
      mode: 'production',
      target: 'async-node',
      devtool: false,
      optimization: { minimize: false, splitChunks: { chunks: 'async', minSize: 1 } },
      output: {
        path: outputDirectory,
        publicPath: 'auto',
        filename: '[name].js',
        chunkFilename: '[id]-[contenthash].js',
        uniqueName: CONTAINER_NAME,
        globalObject: 'this',
        clean: true,
      },
      plugins: [
        new ModuleFederationPlugin({
          name: CONTAINER_NAME,
          filename: 'remoteEntry.js',
          exposes: { './storyA': './storyA.js', './storyB': './storyB.js' },
          library: { type: 'commonjs-module', name: CONTAINER_NAME },
          remoteType: 'script',
          runtimePlugins: [require.resolve('@module-federation/node/runtimePlugin')],
          dts: false,
        }),
      ],
    });

    compiler.run((error, stats) => {
      compiler.close(() => undefined);
      if (error) {
        reject(error);
        return;
      }
      if (stats?.hasErrors()) {
        reject(new Error(stats.toString({ all: false, errors: true })));
        return;
      }
      resolve();
    });
  });

/**
 * Builds a federated remote with the same plugin options getRspackConfigForQpqRemote uses, then loads it back the way the lambda loader
 * (loadFederatedStory in actionprocessor-aws) does. This covers both @module-federation/enhanced (build plugin and runtime) and the
 * @module-federation/node runtime plugin, so an upgrade of either that breaks the round trip fails here.
 */
describe('module federation round trip', () => {
  let workDirectory: string;
  let entryPath: string;

  beforeAll(async () => {
    workDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'qpq-mf-round-trip-'));
    const sourceDirectory = path.join(workDirectory, 'src');
    fs.mkdirSync(sourceDirectory);
    fs.writeFileSync(path.join(sourceDirectory, 'shared.js'), 'export const greet = (name) => `hello ${name}`;\n');
    fs.writeFileSync(path.join(sourceDirectory, 'storyA.js'), "import { greet } from './shared';\nexport const storyA = () => greet('a');\n");
    fs.writeFileSync(path.join(sourceDirectory, 'storyB.js'), "import { greet } from './shared';\nexport const storyB = () => greet('b');\n");

    const outputDirectory = path.join(workDirectory, 'dist');
    await buildRemote(sourceDirectory, outputDirectory);
    entryPath = path.join(outputDirectory, 'remoteEntry.js');
  }, 120_000);

  afterAll(() => {
    fs.rmSync(workDirectory, { recursive: true, force: true });
  });

  it('writes a container entry and splits the shared code into its own chunk', () => {
    const files = fs.readdirSync(path.dirname(entryPath));

    expect(files).toContain('remoteEntry.js');
    // remoteEntry plus at least the two expose chunks and the shared chunk
    expect(files.filter((file) => file.endsWith('.js')).length).toBeGreaterThanOrEqual(4);
  });

  it('exports a container with get and init', () => {
    const containerModule = createRequire(entryPath)(entryPath);
    const container = containerModule[CONTAINER_NAME] ?? containerModule.default ?? containerModule;

    expect(typeof container.get).toBe('function');
    expect(typeof container.init).toBe('function');
  });

  it('loads each exposed module through the runtime', async () => {
    const containerModule = createRequire(entryPath)(entryPath);
    (globalThis as Record<string, unknown>)[CONTAINER_NAME] = containerModule[CONTAINER_NAME] ?? containerModule.default ?? containerModule;

    init({ name: 'qpq_round_trip_host', remotes: [] });
    registerRemotes([{ name: `${CONTAINER_NAME}__v1`, entry: entryPath, type: 'global', entryGlobalName: CONTAINER_NAME }]);

    const moduleA = await loadRemote<{ storyA: () => string }>(`${CONTAINER_NAME}__v1/storyA`);
    const moduleB = await loadRemote<{ storyB: () => string }>(`${CONTAINER_NAME}__v1/storyB`);

    expect(moduleA?.storyA()).toBe('hello a');
    expect(moduleB?.storyB()).toBe('hello b');
  });
});
