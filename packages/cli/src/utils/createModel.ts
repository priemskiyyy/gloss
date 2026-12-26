import type { Model } from "src/types/Model";
import { readAnswer } from "src/utils/internal/readAnswer";
import { writePrompt } from "src/utils/internal/writePrompt";

/**
 * Makes a `model` out of a language model. It writes the question, with the rules of the language, and reads the answer.
 *
 * @example
 * model: createModel(async (prompt) => {
 *   const { text } = await generateText({ model: yours, prompt });
 *
 *   return text;
 * }),
 */
export const createModel =
  (ask: (prompt: string) => Promise<string>): Model =>
  async (task) => {
    const answer = readAnswer(await ask(writePrompt(task)));

    return Object.fromEntries(
      task.texts.flatMap(({ id }, index) => {
        // An id may be a whole sentence, and no model repeats those without a mistake. So it answers with a number.
        const words = answer.get(`${index + 1}`);

        if (words === undefined) {
          return [];
        }

        return [[id, words]];
      }),
    );
  };
