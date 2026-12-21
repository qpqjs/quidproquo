import type { RuleSetRule } from '@rspack/core';

/**
 * Bundles an app's own yaml files as their text, for lambdas and federated remotes alike. Json has no rule on purpose: rspack already
 * gives an imported json file as its value, which is also what the dev server and the type check say it is.
 */
export const yamlSourceRule: RuleSetRule = {
  test: /\.yaml$/,
  type: 'asset/source',
  exclude: /node_modules/,
};
