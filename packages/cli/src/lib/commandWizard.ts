import { Nullable } from '@qpqjs/core';

import { createAlternateScreen } from './alternateScreen';
import { CommandLine } from './CommandLine';
import { formatCommandLine } from './formatCommandLine';
import { setCommandLineArg } from './setCommandLineArg';

/**
 * Builds a command line while a command settles its options, one flag at a time, whether the answer came from a flag,
 * an env var, the only choice or a question. Each question is asked full screen under the command so far.
 */
export type CommandWizard = {
  /** Records a settled option. Leave `value` out for a flag with no value, such as `--build-only`. */
  set: (flag: string, value?: string) => void;
  /** The command line so far. */
  getLine: () => CommandLine;
  /** Whether any question has been asked, so whether the user (not a flag) chose some of the line. */
  askedAnything: () => boolean;
  /** Adds a line shown under the command for the rest of the questions, such as why a question was skipped. */
  note: (text: string) => void;
  /** Called by the prompt helpers before each question: draws the command so far at the top of the full screen view. */
  beforePrompt: () => void;
  /** Leaves the full screen view, if it was opened. */
  closeScreen: () => void;
};

let activeWizard: Nullable<CommandWizard> = null;

/** The wizard of the command now settling its options, or null outside one. The prompt helpers draw its header. */
export const getActiveCommandWizard = (): Nullable<CommandWizard> => activeWizard;

/** Makes `wizard` the active one (or clears it with null). Only `runCommandWizard` calls this. */
export const setActiveCommandWizard = (wizard: Nullable<CommandWizard>): void => {
  activeWizard = wizard;
};

/** A wizard for `qpq <commandName>`, starting with no flags and no screen open. */
export const createCommandWizard = (commandName: string): CommandWizard => {
  let line: CommandLine = { commandName, args: [] };
  let asked = false;
  const notes: string[] = [];
  const screen = createAlternateScreen();

  return {
    set: (flag, value) => {
      line = setCommandLineArg(line, value === undefined ? { flag } : { flag, value });
    },
    getLine: () => line,
    askedAnything: () => asked,
    note: (text) => {
      notes.push(text);
    },
    beforePrompt: () => {
      asked = true;
      screen.draw(`command: ${formatCommandLine(line)}\n${notes.map((text) => `\nnote: ${text}`).join('')}\n`);
    },
    closeScreen: screen.close,
  };
};
