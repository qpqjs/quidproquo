/** One flag on a built command line: `--app shop`, or a flag with no value such as `--build-only`. */
export type CommandLineArg = {
  flag: string;
  value?: string;
};

/** A qpq command line as the wizard builds it: the command name, then its flags in the order they were settled. */
export type CommandLine = {
  commandName: string;
  args: CommandLineArg[];
};
