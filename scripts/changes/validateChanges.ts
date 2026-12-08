import Ajv, { ErrorObject, ValidateFunction } from 'ajv';

import { Change } from './Change';
import { ChangeImpact } from './ChangeImpact';
import { ChangesFile } from './ChangesFile';
import { ChangesInput, ChangesTextFile } from './ChangesInput';
import { compareVersions } from './compareVersions';

const NEXT_FILE_EXTENSION = '.json';

type Parsed = { ok: true; value: unknown } | { ok: false; problem: string };

const parseJson = (file: ChangesTextFile): Parsed => {
  try {
    return { ok: true, value: JSON.parse(file.text) };
  } catch (error) {
    return { ok: false, problem: `${file.fileName}: not valid JSON (${error instanceof Error ? error.message : String(error)})` };
  }
};

const describeSchemaError = (fileName: string, error: ErrorObject): string => {
  const where = error.instancePath ? ` ${error.instancePath}` : '';
  const allowed = Array.isArray(error.params.allowedValues) ? ` (${error.params.allowedValues.join(', ')})` : '';
  const extra = typeof error.params.additionalProperty === 'string' ? ` ("${error.params.additionalProperty}")` : '';

  return `${fileName}${where}: ${error.message}${allowed}${extra}`;
};

// The `if`/`then` pair in the change schema reports a bare `must match "then" schema` beside the real
// error (the missing upgradePath), so that one adds nothing.
const schemaProblems = (fileName: string, validate: ValidateFunction, value: unknown): string[] => {
  if (validate(value)) {
    return [];
  }

  return (validate.errors ?? []).filter((error) => error.keyword !== 'if').map((error) => describeSchemaError(fileName, error));
};

const isCalendarDate = (date: string): boolean => {
  const parsed = new Date(`${date}T00:00:00Z`);

  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(date);
};

const releaseProblems = (fileName: string, changes: ChangesFile): string[] => {
  const problems: string[] = [];

  changes.releases.forEach((release, index) => {
    if (!isCalendarDate(release.date)) {
      problems.push(`${fileName}: ${release.version} has the date ${release.date}, which is not a real day`);
    }

    const newer = changes.releases[index - 1];
    if (newer && compareVersions(newer.version, release.version) <= 0) {
      problems.push(`${fileName}: ${release.version} comes after ${newer.version}, but releases are listed newest first with no version twice`);
    }
  });

  return problems;
};

const nextFileProblems = (source: string, fileName: string, change: Change, packageNames: string[]): string[] => {
  const problems: string[] = [];

  if (fileName !== `${change.id}${NEXT_FILE_EXTENSION}`) {
    problems.push(`${source}: the file must be named after its id, ${change.id}${NEXT_FILE_EXTENSION}`);
  }

  change.packages
    .filter((name) => !packageNames.includes(name))
    .forEach((name) => problems.push(`${source}: ${name} is not a package this repo publishes`));

  // A change an app has to act on is followed step by step, often in a codebase its reader did not write, so
  // it must also say where to look and how to tell the work is done. Released changes are not held to this:
  // some were written before the rule.
  if (change.impact !== ChangeImpact.None) {
    if (!change.detect) {
      problems.push(`${source}: a change with the impact ${change.impact} must say how to find the code it affects (detect)`);
    }

    if (!change.verify) {
      problems.push(`${source}: a change with the impact ${change.impact} must say how to know the upgrade is done (verify)`);
    }
  }

  // Whether a data change holds up everything after it is a call only its author can make, so it is made here.
  if (change.impact === ChangeImpact.Data && !change.deploy) {
    problems.push(`${source}: a change with the impact data must say when the app has to be deployed (deploy)`);
  }

  return problems;
};

type KnownChange = { change: Change; source: string; isReleased: boolean };

const deployProblems = (known: KnownChange[]): string[] => {
  const byId = new Map(known.map((each) => [each.change.id, each]));
  const problems: string[] = [];

  known.forEach(({ change, source, isReleased }) => {
    if (change.deploy && change.impact !== ChangeImpact.Data) {
      problems.push(`${source}: ${change.id} sets deploy, which only a change with the impact data may`);
    }

    (change.requiresDeployed ?? []).forEach((id) => {
      const required = byId.get(id);

      if (id === change.id) {
        problems.push(`${source}: ${change.id} cannot require itself to be deployed first`);
      } else if (!required) {
        problems.push(`${source}: ${change.id} requires ${id} to be deployed first, but there is no change with that id`);
      } else if (required.change.impact !== ChangeImpact.Data) {
        problems.push(`${source}: ${change.id} requires ${id} to be deployed first, but ${id} is not a data change`);
      } else if (isReleased && !required.isReleased) {
        problems.push(`${source}: ${change.id} is released and requires ${id} to be deployed first, but ${id} is not released`);
      }
    });
  });

  return problems;
};

const duplicateIdProblems = (idSources: [id: string, source: string][]): string[] => {
  const sourcesById = new Map<string, string[]>();
  idSources.forEach(([id, source]) => sourcesById.set(id, [...(sourcesById.get(id) ?? []), source]));

  return [...sourcesById.entries()]
    .filter(([, sources]) => sources.length > 1)
    .map(([id, sources]) => `the id ${id} is used ${sources.length} times (${sources.join(', ')}); an id is never reused`);
};

/**
 * Checks the released changes file and every unreleased change file, and returns one line per problem
 * (none when everything is valid). Each file is checked against its schema; on top of that the released
 * versions must be real days, in order, newest first; each unreleased file must be named after its id, name
 * packages that exist and, when an app has to act on it, say how to find the affected code and how to know the
 * upgrade is done, and when it is a data change, when the app has to be deployed; no id may be used twice anywhere;
 * and a change that requires others to be deployed first must name data changes that exist.
 */
export const validateChanges = (input: ChangesInput): string[] => {
  const ajv = new Ajv({ allErrors: true });
  const validateChange = ajv.compile(input.changeSchema);
  const validateChangesFile = ajv.compile(input.changesSchema);

  const problems: string[] = [];
  const idSources: [id: string, source: string][] = [];
  const known: KnownChange[] = [];

  const parsedChanges = parseJson(input.changesFile);
  if (!parsedChanges.ok) {
    problems.push(parsedChanges.problem);
  } else {
    const fileProblems = schemaProblems(input.changesFile.fileName, validateChangesFile, parsedChanges.value);
    problems.push(...fileProblems);

    if (fileProblems.length === 0) {
      const changes = parsedChanges.value as ChangesFile;
      problems.push(...releaseProblems(input.changesFile.fileName, changes));
      changes.releases.forEach((release) =>
        release.changes.forEach((change) => {
          const source = `${input.changesFile.fileName} ${release.version}`;
          idSources.push([change.id, source]);
          known.push({ change, source, isReleased: true });
        }),
      );
    }
  }

  input.nextFiles.forEach((file) => {
    if (!file.fileName.endsWith(NEXT_FILE_EXTENSION)) {
      problems.push(`next/${file.fileName}: only ${NEXT_FILE_EXTENSION} files, one per change, belong in next/`);
      return;
    }

    const source: ChangesTextFile = { ...file, fileName: `next/${file.fileName}` };
    const parsed = parseJson(source);
    if (!parsed.ok) {
      problems.push(parsed.problem);
      return;
    }

    const fileProblems = schemaProblems(source.fileName, validateChange, parsed.value);
    problems.push(...fileProblems);

    if (fileProblems.length === 0) {
      const change = parsed.value as Change;
      problems.push(...nextFileProblems(source.fileName, file.fileName, change, input.packageNames));
      idSources.push([change.id, source.fileName]);
      known.push({ change, source: source.fileName, isReleased: false });
    }
  });

  return [...problems, ...duplicateIdProblems(idSources), ...deployProblems(known)];
};
