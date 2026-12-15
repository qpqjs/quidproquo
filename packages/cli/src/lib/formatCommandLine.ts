import { CommandLine } from './CommandLine';

/** Characters a POSIX shell reads as plain text; a value made of anything else is single quoted. */
const SHELL_SAFE = /^[A-Za-z0-9_./:,=@%+-]+$/;

/** A value as it can be pasted into a shell: unchanged when safe, otherwise single quoted with any single quote escaped. */
const quoteForShell = (value: string): string => (value !== '' && SHELL_SAFE.test(value) ? value : `'${value.replace(/'/g, `'\\''`)}'`);

/** The command line as one runnable string, `qpq <command> --flag value ...`, ready to copy into a terminal or a CI step. */
export const formatCommandLine = (line: CommandLine): string =>
  ['qpq', line.commandName, ...line.args.flatMap((arg) => (arg.value === undefined ? [arg.flag] : [arg.flag, quoteForShell(arg.value)]))].join(' ');
