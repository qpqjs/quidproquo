import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { findWorkspaceImportCycles } from './circularImports';

/** Writes each file (path relative to the root) with its contents, creating folders as needed. */
const writeFiles = async (root: string, files: Record<string, string>): Promise<void> => {
  for (const [relativePath, contents] of Object.entries(files)) {
    const fullPath = path.join(root, relativePath);
    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, contents);
  }
};

describe('findWorkspaceImportCycles', () => {
  let root: string;

  beforeEach(async () => {
    // realpath: on macOS the temp folder is a symlink, and the scan reports paths relative to the real one.
    root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'qpq-circular-')));
  });

  afterEach(async () => {
    await fs.rm(root, { recursive: true, force: true });
  });

  it('finds no cycles in workspaces whose imports only go one way', async () => {
    await writeFiles(root, {
      'package.json': JSON.stringify({ workspaces: ['packages/*'] }),
      'packages/one/src/index.ts': "import { helper } from './helper';\nexport const value = helper();\n",
      'packages/one/src/helper.ts': 'export const helper = (): number => 1;\n',
    });

    await expect(findWorkspaceImportCycles(root)).resolves.toEqual([]);
  });

  it('reports a cycle between two TypeScript files, as paths from the repo root', async () => {
    await writeFiles(root, {
      'package.json': JSON.stringify({ workspaces: ['packages/*'] }),
      'packages/one/src/a.ts': "import { b } from './b';\nexport const a = (): number => b() + 1;\n",
      'packages/one/src/b.ts': "import { a } from './a';\nexport const b = (): number => a() + 1;\n",
    });

    await expect(findWorkspaceImportCycles(root)).resolves.toEqual([['packages/one/src/a.ts', 'packages/one/src/b.ts']]);
  });

  it('reads TSX and follows a cycle that passes through it', async () => {
    await writeFiles(root, {
      'package.json': JSON.stringify({ workspaces: ['packages/*'] }),
      'packages/one/src/View.tsx': "import { label } from './label';\nexport const View = () => <span>{label()}</span>;\n",
      'packages/one/src/label.ts': "import { View } from './View';\nexport const label = (): string => String(View);\n",
    });

    await expect(findWorkspaceImportCycles(root)).resolves.toEqual([['packages/one/src/View.tsx', 'packages/one/src/label.ts']]);
  });

  it('ignores a cycle made only of type imports, which the compiler erases', async () => {
    await writeFiles(root, {
      'package.json': JSON.stringify({ workspaces: ['packages/*'] }),
      'packages/one/src/a.ts': "import type { B } from './b';\nexport type A = { b?: B };\n",
      'packages/one/src/b.ts': "import type { A } from './a';\nexport type B = { a?: A };\n",
    });

    await expect(findWorkspaceImportCycles(root)).resolves.toEqual([]);
  });

  it('skips built output and declaration files', async () => {
    await writeFiles(root, {
      'package.json': JSON.stringify({ workspaces: ['packages/*'] }),
      'packages/one/src/index.ts': 'export const value = 1;\n',
      'packages/one/src/lib/a.ts': "import { b } from './b';\nexport const a = (): number => b();\n",
      'packages/one/src/lib/b.ts': "import { a } from './a';\nexport const b = (): number => a();\n",
      'packages/one/src/types.d.ts': "import './types.d';\n",
    });

    await expect(findWorkspaceImportCycles(root)).resolves.toEqual([]);
  });

  it('scans every workspace a glob or a plain path names, and only their src folders', async () => {
    await writeFiles(root, {
      'package.json': JSON.stringify({ workspaces: ['packages/*', 'tools/build'] }),
      'packages/one/src/a.ts': "import { b } from './b';\nexport const a = (): number => b();\n",
      'packages/one/src/b.ts': "import { a } from './a';\nexport const b = (): number => a();\n",
      'tools/build/src/c.ts': "import { d } from './d';\nexport const c = (): number => d();\n",
      'tools/build/src/d.ts': "import { c } from './c';\nexport const d = (): number => c();\n",
      'packages/one/scripts/e.ts': "import { f } from './f';\nexport const e = (): number => f();\n",
      'packages/one/scripts/f.ts': "import { e } from './e';\nexport const f = (): number => e();\n",
    });

    const cycles = await findWorkspaceImportCycles(root);

    expect(cycles).toHaveLength(2);
    expect(cycles).toEqual(
      expect.arrayContaining([
        ['packages/one/src/a.ts', 'packages/one/src/b.ts'],
        ['tools/build/src/c.ts', 'tools/build/src/d.ts'],
      ]),
    );
  });
});
