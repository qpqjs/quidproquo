import { existsSync, readdirSync, readFileSync } from 'fs';
import { join } from 'path';

import { ChangesInput, ChangesTextFile } from './ChangesInput';

const CHANGES_FILE_NAME = 'changes.json';

const readText = (path: string): string => readFileSync(path, 'utf8');

const readJson = (path: string): Record<string, any> => JSON.parse(readText(path));

const loadPublishedPackageNames = (root: string): string[] => {
  const workspaces: string[] = readJson(join(root, 'package.json')).workspaces ?? [];

  return workspaces
    .map((workspace) => readJson(join(root, workspace, 'package.json')))
    .filter((manifest) => !manifest.private)
    .map((manifest) => manifest.name);
};

// The folder is only there while something is unreleased: git keeps no empty folders.
const loadNextFiles = (nextDir: string): ChangesTextFile[] => {
  if (!existsSync(nextDir)) {
    return [];
  }

  return readdirSync(nextDir, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => ({ fileName: entry.name, text: readText(join(nextDir, entry.name)) }))
    .sort((a, b) => a.fileName.localeCompare(b.fileName));
};

/** Reads everything the changes check needs from a checkout of the repo at `root`. */
export const loadChangesInput = (root: string): ChangesInput => {
  const changesDir = join(root, 'changes');

  return {
    changesFile: { fileName: CHANGES_FILE_NAME, text: readText(join(changesDir, CHANGES_FILE_NAME)) },
    nextFiles: loadNextFiles(join(changesDir, 'next')),
    changeSchema: readJson(join(changesDir, 'change.schema.json')),
    changesSchema: readJson(join(changesDir, 'changes.schema.json')),
    packageNames: loadPublishedPackageNames(root),
  };
};
