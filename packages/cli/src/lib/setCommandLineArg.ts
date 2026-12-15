import { CommandLine, CommandLineArg } from './CommandLine';

/** A copy of the command line with one flag set: a flag already on it keeps its place and takes the new value, a new one goes on the end. */
export const setCommandLineArg = (line: CommandLine, arg: CommandLineArg): CommandLine => {
  const exists = line.args.some((existing) => existing.flag === arg.flag);

  return {
    ...line,
    args: exists ? line.args.map((existing) => (existing.flag === arg.flag ? arg : existing)) : [...line.args, arg],
  };
};
