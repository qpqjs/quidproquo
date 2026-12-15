import { CommandWizard, createCommandWizard, setActiveCommandWizard } from './commandWizard';
import { createOutput } from './createOutput';
import { formatCommandLine } from './formatCommandLine';
import { isPromptExit } from './isPromptExit';
import { promptYesNo } from './prompts';

const out = createOutput('cli');

/** What a wizard command does: `settle` works out every option (asking for what is missing), `run` acts on the result. */
export type RunCommandWizardOptions<TSettled> = {
  commandName: string;
  settle: (wizard: CommandWizard) => Promise<TSettled>;
  run: (settled: TSettled) => Promise<void>;
};

/**
 * Runs a command through its wizard. Questions are asked full screen with the command growing at the top. When they
 * are done the screen closes and the finished command is printed, ready to copy into CI, then run once confirmed.
 * Ctrl-C part way prints the command so far, so running it asks only what is left. When nothing was asked (every
 * option came from flags, as in CI) the command runs straight away.
 */
export const runCommandWizard = async <TSettled>({ commandName, settle, run }: RunCommandWizardOptions<TSettled>): Promise<void> => {
  const wizard = createCommandWizard(commandName);
  setActiveCommandWizard(wizard);

  let settled: TSettled;
  try {
    settled = await settle(wizard);
  } catch (error) {
    wizard.closeScreen();
    if (isPromptExit(error) && wizard.askedAnything()) {
      out.log(`Stopped. To carry on from here:\n\n  ${formatCommandLine(wizard.getLine())}\n`);
      return;
    }
    throw error;
  } finally {
    setActiveCommandWizard(null);
  }

  wizard.closeScreen();

  if (wizard.askedAnything()) {
    out.log(`Ready to execute:\n\n  ${formatCommandLine(wizard.getLine())}\n`);
    if (!(await promptYesNo('Run it now?'))) {
      return;
    }
  }

  await run(settled);
};
