import { nameLanguage } from "@priemskiyyy/gloss/tools";
import type { Asked } from "src/types/Asked";
import type { Task } from "src/types/Task";
import { describeForms } from "src/utils/internal/describeForms";

const listRules = ({ to, syntax }: Task) => {
  if (syntax === "i18next") {
    return [
      "Values stand in two braces, as in {{name}} and {{sum, currency}}. Keep each of them as it is. You may move it.",
      `A text with "form" is only for the numbers of that form. The forms are ${describeForms(to)}.`,
    ];
  }

  return [
    "The texts are ICU messages. Keep every {value}, and every format in it, such as {sum, number}. You may move it.",
    `In {count, plural, …} write each form that the language has: ${describeForms(to)}. "#" is the number, and stays.`,
    'In {role, select, …} keep the names of the arms, as in "admin {…}", and translate what is in the braces.',
    "An apostrophe in front of a brace switches the value off, so write ’ and not '.",
  ];
};

const describe = (
  { text, form, note, files, refused }: Asked,
  index: number,
) => ({
  number: index + 1,
  text,
  ...(form !== null && { form }),
  ...(note !== null && { note }),
  files,
  ...(refused !== null && {
    refused: refused.words,
    because: refused.reasons,
  }),
});

/** Everything that a language model has to know to do a task. */
export const writePrompt = (task: Task) => {
  const { from, to, texts } = task;

  const rules = [
    "Write what an app would say in that language, and not word for word. A text of a button is short.",
    "Use the same word for the same thing in all texts.",
    '"note" is from whoever wrote the text, and "files" says where it is shown.',
    "Keep every tag, such as <link>…</link>, around the words that it belongs to.",
    ...listRules(task),
    ...(texts.some(({ refused }) => refused !== null)
      ? ['"refused" is what you wrote before, and "because" is what was wrong.']
      : []),
  ];

  return [
    `Translate the texts of an app from ${nameLanguage(from, "en")} (${from}) to ${nameLanguage(to, "en")} (${to}).`,
    rules.map((rule) => `- ${rule}`).join("\n"),
    'Answer with one JSON object and nothing else, the number of each text with its translation: {"1": "…", "2": "…"}',
    JSON.stringify(texts.map(describe), null, 1),
  ].join("\n\n");
};
