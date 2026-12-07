import { ESLint, RuleTester } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';

import rule from './filename-matches-export.mjs';

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({ languageOptions: { ecmaVersion: 2022, sourceType: 'module' } });

ruleTester.run('filename-matches-export', rule, {
  valid: [
    { code: 'export const askTenantRead = 1;', filename: 'askTenantRead.ts' },
    { code: 'export const askTenantReadBase = 1; export const askTenantRead = 2;', filename: 'askTenantRead.ts' },
    { code: 'export const MAX_ITEMS = 3000;', filename: 'maxItems.ts' },
    { code: 'export const MAX_ITEMS = 3000;', filename: 'MAX_ITEMS.ts' },
    { code: 'export const a = 1; export const b = 2;', filename: 'anything.ts' },
    { code: 'export default 1;', filename: 'anything.ts' },
    { code: 'export const a = 1;', filename: 'index.ts' },
    { code: 'export const collectExports = 1;', filename: 'collectExports.mjs' },
  ],
  invalid: [
    { code: 'export const askTenantRead = 1;', filename: 'tenantRead.ts', errors: [{ messageId: 'mismatch' }] },
    {
      code: 'export const MAX_ITEMS = 3000;',
      filename: 'limits.ts',
      errors: [{ messageId: 'mismatch', data: { file: 'limits.ts', name: 'MAX_ITEMS', expected: 'MAX_ITEMS' } }],
    },
    { code: 'export const MAX_ITEMS = 3000;', filename: 'max_items.ts', errors: [{ messageId: 'mismatch' }] },
    { code: 'export const collectExports = 1;', filename: 'exportsOfFile.mjs', errors: [{ messageId: 'mismatch' }] },
  ],
});

/** Lints TypeScript text with the real TypeScript parser and only this rule on, as if it lived at `filePath`. */
const lintTypeScript = async (code, filePath) => {
  const eslint = new ESLint({
    overrideConfigFile: true,
    overrideConfig: [
      {
        files: ['**/*.ts'],
        languageOptions: { parser: tseslint.parser },
        linterOptions: { reportUnusedDisableDirectives: 'error' },
        plugins: { qpq: { rules: { 'filename-matches-export': rule } } },
        rules: { 'qpq/filename-matches-export': 'error' },
      },
    ],
  });
  const [result] = await eslint.lintText(code, { filePath });

  return result.messages;
};

// The rule tester above parses plain JavaScript. Source files are TypeScript, read by the TypeScript parser,
// and where that parser says a file starts decides whether a disable comment at the top covers the report.
describe('filename-matches-export under the TypeScript parser', () => {
  it('reads the exports of TypeScript-only syntax', async () => {
    const messages = await lintTypeScript("export enum Kind {\n  First = 'first',\n}\n", 'virtual/src/wrongName.ts');

    expect(messages).toHaveLength(1);
    expect(messages[0]).toMatchObject({ ruleId: 'qpq/filename-matches-export', messageId: 'mismatch', line: 1, column: 1 });
  });

  it('accepts a TypeScript file named after its export', async () => {
    expect(await lintTypeScript('export type Kind = { id: string };\n', 'virtual/src/Kind.ts')).toEqual([]);
  });

  it('reports on the first line of code, below any comments that open the file', async () => {
    const code = '// A note that opens the file.\n\n/* Another one. */\nexport const value = 1;\n';

    const messages = await lintTypeScript(code, 'virtual/src/wrongName.ts');

    expect(messages).toHaveLength(1);
    expect(messages[0]).toMatchObject({ ruleId: 'qpq/filename-matches-export', line: 4, column: 1 });
  });

  it('is switched off by a disable comment on the first line', async () => {
    const code = '/* eslint-disable qpq/filename-matches-export */\nexport const value = 1;\n';

    expect(await lintTypeScript(code, 'virtual/src/wrongName.ts')).toEqual([]);
  });

  it('is switched off by a disable comment that follows another comment', async () => {
    const code = '// A note that opens the file.\n/* eslint-disable qpq/filename-matches-export */\nexport const value = 1;\n';

    expect(await lintTypeScript(code, 'virtual/src/wrongName.ts')).toEqual([]);
  });
});
