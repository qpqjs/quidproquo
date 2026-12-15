import { CliError } from '../../lib/CliError';

/**
 * The services batch `batch` (1 based) of `batches` deploys. Names are sorted, then dealt round robin, so every run
 * works out the same groups on its own, and the groups differ in size by at most one. A batch can be empty when there
 * are more batches than services.
 */
export const pickServiceBatch = (services: string[], batches: number, batch: number): string[] => {
  if (batch < 1 || batch > batches) {
    throw new CliError(`--batch ${batch} is out of range: there are ${batches} batches (1 to ${batches}).`);
  }

  return [...services].sort().filter((_service, index) => index % batches === batch - 1);
};
