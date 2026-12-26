import type { Message } from "@priemskiyyy/gloss";
import type { Entries } from "src/types/Entries";
import type { Pair } from "src/types/Pair";
import type { Project } from "src/types/Project";
import type { Remark } from "src/types/Remark";
import type { Shape } from "src/types/Shape";
import { addForms } from "src/utils/internal/addForms";
import { attempt } from "src/utils/internal/attempt";
import { createSay } from "src/utils/internal/createSay";
import { judgeForms } from "src/utils/internal/judgeForms";
import { judgeSaid } from "src/utils/internal/judgeSaid";
import { judgeSameForm } from "src/utils/internal/judgeSameForm";
import { judgeShape } from "src/utils/internal/judgeShape";
import { judgeWriting } from "src/utils/internal/judgeWriting";
import { listNumbers } from "src/utils/internal/listNumbers";
import { listOnce } from "src/utils/internal/listOnce";
import { listTrials } from "src/utils/internal/listTrials";
import { mergeShapes } from "src/utils/internal/mergeShapes";
import { readShape } from "src/utils/internal/readShape";
import { showsNumber } from "src/utils/internal/showsNumber";
import { tellWrong } from "src/utils/internal/tellWrong";

/** Compares translations with the texts in the code, and tells what is wrong and what only looks odd. */
export const createComparer = (
  project: Project,
  {
    language,
    catalog,
    forms,
  }: {
    language: string;
    catalog: Entries;
    /** What i18next says for each number in the source. Empty when `language` is the source, as its forms are what is compared. */
    forms: Entries;
  },
) => {
  const { source, syntax } = project;
  const sayText = createSay(project, source, forms);
  const sayWords = createSay(project, language, catalog);
  const numbers = listNumbers(language);

  const isSameLanguage =
    new Intl.Locale(source).language === new Intl.Locale(language).language;

  /** i18next keeps the forms apart. Then one that is missing is an entry that is missing. */
  const judgeNumbers = (needed: Shape, own: Shape, pairs: Pair[]) => {
    if (syntax === "i18next") {
      return judgeSameForm(own, { language, isSource: false });
    }

    return judgeForms(needed, own, {
      language,
      isShown: (name) =>
        pairs.some(({ words }) => showsNumber(words, words.trial.values[name])),
    });
  };

  const judge = (message: Message, known: Entries): Remark[] => {
    const { text } = message;
    const needed = attempt(() => readShape(text, syntax));

    // It is told for the source, and not again for each language.
    if (needed.isBroken) {
      return [];
    }

    const words = [...known.values()];

    const own = attempt(() =>
      addForms(readShape(words.join("\n"), syntax), known),
    );

    if (own.isBroken) {
      return [tellWrong(own.reason)];
    }

    const shapes = { needed: needed.value, own: own.value };
    const trials = listTrials(mergeShapes(shapes.needed, shapes.own), numbers);

    const before = attempt(() =>
      trials.map((trial) => sayText(message, shapes.needed, trial)),
    );

    if (before.isBroken) {
      return [];
    }

    const after = attempt(() =>
      before.value.map((one) => ({
        text: one,
        words: sayWords(message, shapes.needed, one.trial),
      })),
    );

    const pairs = after.isBroken ? [] : after.value;

    return [
      ...judgeShape(shapes.needed, shapes.own, language),
      ...(after.isBroken
        ? [tellWrong(after.reason)]
        : judgeSaid({ ...shapes, pairs })),
      ...judgeNumbers(shapes.needed, shapes.own, pairs),
      ...words.flatMap((one) =>
        judgeWriting({ text, words: one, isSameLanguage }),
      ),
    ];
  };

  /** `known` holds the words of this text, without those that nobody wrote. */
  return (message: Message, known: Entries) => listOnce(judge(message, known));
};
