import { App, aws_s3_assets, Stack } from 'aws-cdk-lib';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

/** Makes a fresh stack and returns the hash of an asset built from the directory with the given exclude globs. */
const assetHashFor = (directory: string, exclude: string[]): string => {
  const stack = new Stack(new App(), 'asset-stack');
  return new aws_s3_assets.Asset(stack, 'asset', { path: directory, exclude }).assetHash;
};

/**
 * Code.fromAsset and Source.asset fingerprint a folder and skip the files its exclude globs match. aws-cdk-lib does that matching with its
 * bundled minimatch, so this pins the behaviour across aws-cdk-lib upgrades.
 */
describe('asset exclude globs', () => {
  let directory: string;

  beforeEach(() => {
    directory = fs.mkdtempSync(path.join(os.tmpdir(), 'qpq-asset-'));
    fs.writeFileSync(path.join(directory, 'index.js'), 'exports.handler = () => 1;\n');
    fs.mkdirSync(path.join(directory, 'maps'));
    fs.writeFileSync(path.join(directory, 'maps', 'index.js.map'), '{}');
  });

  afterEach(() => {
    fs.rmSync(directory, { recursive: true, force: true });
  });

  it('ignores changes to excluded files when hashing', () => {
    const before = assetHashFor(directory, ['**/*.map']);
    fs.writeFileSync(path.join(directory, 'maps', 'index.js.map'), '{"changed":true}');

    expect(assetHashFor(directory, ['**/*.map'])).toBe(before);
  });

  it('picks up changes to files that are not excluded', () => {
    const before = assetHashFor(directory, ['**/*.map']);
    fs.writeFileSync(path.join(directory, 'index.js'), 'exports.handler = () => 2;\n');

    expect(assetHashFor(directory, ['**/*.map'])).not.toBe(before);
  });

  it('honours negated globs', () => {
    const before = assetHashFor(directory, ['maps/*', '!maps/keep.js.map']);
    fs.writeFileSync(path.join(directory, 'maps', 'keep.js.map'), '{}');

    expect(assetHashFor(directory, ['maps/*', '!maps/keep.js.map'])).not.toBe(before);
  });
});
