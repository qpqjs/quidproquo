import { CliError } from './CliError';
import { DeployIdentity } from './DeployIdentity';

/**
 * Formats values as GitHub Actions step outputs: one `name=value` line each, the text a step
 * appends to the file named by `GITHUB_OUTPUT`. Refuses a value holding a line break, which that
 * format would read as the start of another output.
 */
export const formatGithubOutput = (values: DeployIdentity): string =>
  Object.entries(values)
    .map(([name, value]) => {
      if (/[\r\n]/.test(value)) {
        throw new CliError(`Cannot write '${name}' as a GitHub Actions output: its value contains a line break.`);
      }

      return `${name}=${value}\n`;
    })
    .join('');
