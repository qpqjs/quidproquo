import qpqESLintConfig from '@qpqjs/eslint-config';

// B9 exception: the scaffolder talks to the developer through the console.
// G1 exception: step files carry a numeric prefix (008_pinRegistryVersions.ts) so the
// steps directory lists in the order the pipeline runs them; the name after the prefix
// still matches the export.
export default [
  ...qpqESLintConfig,
  { ignores: ['template/**', 'scripts/**'] },
  { rules: { 'no-console': 'off' } },
  { files: ['src/steps/[0-9][0-9][0-9]_*.ts'], rules: { 'qpq/filename-matches-export': 'off' } },
];
