/** Whether an error is inquirer's ExitPromptError (Ctrl-C at a question), which the cli treats as a quiet exit, not a failure. */
export const isPromptExit = (error: unknown): boolean => error instanceof Error && error.name === 'ExitPromptError';
