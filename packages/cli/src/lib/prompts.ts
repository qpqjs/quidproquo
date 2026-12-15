import { getActiveCommandWizard } from './commandWizard';
import { createOutput } from './createOutput';

const out = createOutput('prompts');
// Present a single-choice list prompt and return the selected value.
// @inquirer/prompts is imported lazily so commands only pay for it when
// actually prompting.
export const promptSelect = async (message: string, choices: string[], defaultChoice?: string): Promise<string> => {
  const { select } = await import('@inquirer/prompts');
  getActiveCommandWizard()?.beforePrompt();
  return select({ message, choices, default: defaultChoice });
};

// A single-choice list prompt over labelled values; a choice's optional
// `short` replaces its name in the answer line once picked, and its optional
// `description` renders under the list while it is highlighted.
export const promptSelectDetailed = async <T>(
  message: string,
  choices: { name: string; value: T; short?: string; description?: string }[],
): Promise<T> => {
  const { select } = await import('@inquirer/prompts');
  getActiveCommandWizard()?.beforePrompt();
  return select({ message, choices });
};

// A yes/no list prompt, returning true for "Yes".
export const promptYesNo = async (message: string): Promise<boolean> => (await promptSelect(message, ['No', 'Yes'])) === 'Yes';

/** Options for a free-text question: the answer used when Enter is pressed on an empty line, and a check that returns an error message or true. */
export type PromptTextOptions = {
  defaultValue?: string;
  validate?: (value: string) => string | true;
};

/** A free-text question, also used where a y/n is too easy to fat-finger (destructive confirmations that require typing the target name back). */
export const promptText = async (message: string, options: PromptTextOptions = {}): Promise<string> => {
  const { input } = await import('@inquirer/prompts');
  getActiveCommandWizard()?.beforePrompt();
  return input({ message, default: options.defaultValue, validate: options.validate });
};

// The friction for destructive commands: the target has to be typed back exactly. Resolves
// true when it was; prints why it stops otherwise, so callers only have to bail out.
export const promptTypedConfirmation = async (target: string): Promise<boolean> => {
  const confirmation = await promptText(`Type '${target}' to confirm`);

  if (confirmation !== target) {
    out.log('Confirmation did not match. Exiting!');
    return false;
  }

  return true;
};

// A multi-select checkbox prompt over labelled values; `checked` preselects a choice.
export const promptCheckbox = async <T>(
  message: string,
  choices: { name: string; value: T; checked?: boolean; description?: string }[],
): Promise<T[]> => {
  const { checkbox } = await import('@inquirer/prompts');
  getActiveCommandWizard()?.beforePrompt();
  return checkbox({ message, choices });
};
