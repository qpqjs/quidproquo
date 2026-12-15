import { PlatformAnswers, PlatformQuestion, PlatformQuestionContext } from '../platforms/types';
import { getArgValue } from './args';
import { CliError } from './CliError';
import { CommandWizard } from './commandWizard';
import { promptText } from './prompts';

/**
 * Answers a platform's questions in order: the flag, then the env var, then (on a terminal) the question with the
 * default offered, otherwise the default. A question whose `when` says it does not apply is skipped, and its flag
 * is then an error. A bad flag or env var value is an error. Every answer goes on the wizard.
 */
export const resolvePlatformQuestions = async (
  questions: PlatformQuestion[],
  argv: string[],
  wizard: CommandWizard,
  context: Omit<PlatformQuestionContext, 'answers'>,
): Promise<PlatformAnswers> => {
  const interactive = !!process.stdin.isTTY && !!process.stdout.isTTY;
  const answers: PlatformAnswers = {};

  for (const question of questions) {
    const flagValue = getArgValue(argv, question.flag);

    if (question.when && !question.when({ ...context, answers })) {
      if (flagValue !== undefined) {
        throw new CliError(`${question.flag} does not apply here${question.whenText ? `: ${question.whenText}` : ''}.`);
      }
      const note = interactive ? question.skippedNote?.({ ...context, answers }) : undefined;
      if (note) {
        wizard.note(note);
      }
      continue;
    }

    const given = flagValue ?? (question.envVar ? process.env[question.envVar] || undefined : undefined);

    let answer: string;
    if (given !== undefined) {
      const check = question.validate(given, answers);
      if (check !== true) {
        throw new CliError(`${question.flag}: ${check}`);
      }
      answer = given;
    } else {
      answer = interactive ? await promptText(question.message, { defaultValue: question.defaultValue, validate: (value) => question.validate(value, answers) }) : question.defaultValue;
    }

    answers[question.key] = answer;
    wizard.set(question.flag, answer);
  }

  return answers;
};
