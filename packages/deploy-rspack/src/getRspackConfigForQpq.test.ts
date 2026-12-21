import { defineAwsServiceAccountInfo } from '@qpqjs/config-aws';
import { defineBackendBundleOptions } from '@qpqjs/core';
import { buildTestQpqConfig } from '@qpqjs/testing';

import * as fs from 'fs';
import { createRequire } from 'module';
import * as os from 'os';
import * as path from 'path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Configuration, IgnorePlugin, rspack } from '@rspack/core';

import { getAllRspackConfig, getRspackConfig } from './getRspackConfigForQpq';
import { QpqPlugin } from './plugins';

// The function form of a webpack/rspack external, as this package emits it.
type ExternalFunction = (data: { request: string }, callback: (err?: unknown, external?: string) => void) => void;

describe('getRspackConfig', () => {
  const entries = { handler: './src/handler.ts' };

  it('returns the entries, node target and commonjs output', () => {
    const config = getRspackConfig(buildTestQpqConfig(), 'out', entries, 'node_modules');

    expect(config.entry).toEqual(entries);
    expect(config.target).toBe('node');
    expect(config.output?.path).toBe('out');
    expect(config.output?.filename).toBe('[name]/index.js');
    expect(config.output?.library).toEqual({ type: 'commonjs2' });
  });

  it('uses the configured environment as the build mode when it is an rspack mode', () => {
    const config = getRspackConfig(buildTestQpqConfig([], { environment: 'development' }), 'out', entries, 'node_modules');

    expect(config.mode).toBe('development');
  });

  it('defaults the build mode to production for non-rspack environments', () => {
    const config = getRspackConfig(buildTestQpqConfig([], { environment: 'staging' }), 'out', entries, 'node_modules');

    expect(config.mode).toBe('production');
  });

  it('registers a QpqPlugin for the config', () => {
    const config = getRspackConfig(buildTestQpqConfig(), 'out', entries, 'node_modules');

    expect(config.plugins?.[0]).toBeInstanceOf(QpqPlugin);
  });

  it('adds no layer external when no layer provides modules', () => {
    const config = getRspackConfig(buildTestQpqConfig(), 'out', entries, 'node_modules');

    expect(config.externals).toHaveLength(1);
  });

  describe('layer provided modules', () => {
    const qpqConfig = buildTestQpqConfig([
      defineAwsServiceAccountInfo('111', 'us-east-1', [], {
        apiLayers: [{ name: 'chromium', buildPath: '../layers/chromium.zip', modules: ['@sparticuz/chromium'] }],
      }),
    ]);

    const resolveExternal = (request: string): string | undefined => {
      const config = getRspackConfig(qpqConfig, 'out', entries, 'node_modules');
      const externals = config.externals as unknown as ExternalFunction[];

      expect(externals).toHaveLength(2);

      let result: string | undefined = undefined;
      externals![1]!({ request }, (_err?: unknown, external?: string) => {
        result = external;
      });

      return result;
    };

    it('externalizes a layer provided module', () => {
      expect(resolveExternal('@sparticuz/chromium')).toBe('commonjs2 @sparticuz/chromium');
    });

    it('externalizes subpath imports of a layer provided module', () => {
      expect(resolveExternal('@sparticuz/chromium/bin')).toBe('commonjs2 @sparticuz/chromium/bin');
    });

    it('leaves unrelated modules bundled', () => {
      expect(resolveExternal('@sparticuz/chromium-extra')).toBeUndefined();
      expect(resolveExternal('lodash')).toBeUndefined();
    });
  });

  describe('backend bundle options', () => {
    const qpqConfig = buildTestQpqConfig([
      defineBackendBundleOptions({
        externals: ['sharp'],
        ignoreModules: [{ resource: '^original-fs$', context: 'adm-zip' }],
        ignoreWarnings: [{ module: 'liquidjs', message: 'module\\.createRequire failed parsing argument' }],
      }),
    ]);

    it('externalizes configured externals', () => {
      const config = getRspackConfig(qpqConfig, 'out', entries, 'node_modules');
      const externals = config.externals as unknown as ExternalFunction[];

      let result: string | undefined = undefined;
      externals![1]!({ request: 'sharp' }, (_err?: unknown, external?: string) => {
        result = external;
      });

      expect(result).toBe('commonjs2 sharp');
    });

    it('adds an IgnorePlugin per ignored module', () => {
      const config = getRspackConfig(qpqConfig, 'out', entries, 'node_modules');

      expect(config.plugins?.[2]).toBeInstanceOf(IgnorePlugin);
    });

    it('appends the configured ignore warnings', () => {
      const config = getRspackConfig(qpqConfig, 'out', entries, 'node_modules');

      expect(config.ignoreWarnings).toHaveLength(2);
      expect((config.ignoreWarnings?.[1] as { module?: RegExp }).module?.source).toBe('liquidjs');
    });
  });
});

describe('getAllRspackConfig', () => {
  const entries = { handler: './src/handler.ts' };

  it('passes through the provided output and node module paths', () => {
    const config = getAllRspackConfig(buildTestQpqConfig(), entries, 'dist', 'vendor');

    expect(config.output?.path).toBe('dist');
  });

  it('defaults the output path to build when omitted', () => {
    const config = getAllRspackConfig(buildTestQpqConfig(), entries);

    expect(config.output?.path).toBe('build');
  });
});

/** Bundles one file with a config's module rules, and resolves with what the bundle exports. */
const bundleWithRulesOf = (config: Configuration, workDirectory: string): Promise<Record<string, unknown>> =>
  new Promise((resolve, reject) => {
    const outputDirectory = fs.mkdtempSync(path.join(workDirectory, 'out-'));
    const compiler = rspack({
      context: workDirectory,
      entry: './entry.js',
      mode: 'production',
      target: 'node',
      devtool: false,
      output: { path: outputDirectory, filename: 'index.cjs', library: { type: 'commonjs2' } },
      module: config.module,
    });

    compiler.run((error, stats) => {
      compiler.close(() => undefined);
      if (error || stats?.hasErrors()) {
        reject(error ?? new Error(stats?.toString({ all: false, errors: true })));
        return;
      }
      resolve(createRequire(__filename)(path.join(outputDirectory, 'index.cjs')));
    });
  });

describe('imported data files', () => {
  let workDirectory: string;

  beforeAll(() => {
    workDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'qpq-data-files-'));
    fs.writeFileSync(path.join(workDirectory, 'enemies.json'), '{ "golbin": { "hitpoints": 20 } }');
    fs.writeFileSync(path.join(workDirectory, 'enemies.yaml'), 'golbin:\n  hitpoints: 20\n');
    fs.writeFileSync(
      path.join(workDirectory, 'entry.js'),
      "import json from './enemies.json';\nimport yaml from './enemies.yaml';\nexport { json, yaml };\n",
    );
  });

  afterAll(() => {
    fs.rmSync(workDirectory, { recursive: true, force: true });
  });

  it('gives json as its value and yaml as its text', async () => {
    const config = getRspackConfig(buildTestQpqConfig(), 'out', { handler: './src/handler.ts' }, 'node_modules');
    const { json, yaml } = await bundleWithRulesOf(config, workDirectory);

    expect(json).toEqual({ golbin: { hitpoints: 20 } });
    expect(yaml).toBe('golbin:\n  hitpoints: 20\n');
  });
});
