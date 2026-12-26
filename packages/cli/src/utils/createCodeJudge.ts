import type { Message } from "@priemskiyyy/gloss";
import type { Entries } from "src/types/Entries";
import type { Project } from "src/types/Project";
import type { Remark } from "src/types/Remark";
import type { Shape } from "src/types/Shape";
import { addForms } from "src/utils/internal/addForms";
import { attempt } from "src/utils/internal/attempt";
import { createSay } from "src/utils/internal/createSay";
import { judgeForms } from "src/utils/internal/judgeForms";
import { judgeSameForm } from "src/utils/internal/judgeSameForm";
import { judgeShown } from "src/utils/internal/judgeShown";
import { judgeTwins } from "src/utils/internal/judgeTwins";
import { listNumbers } from "src/utils/internal/listNumbers";
import { listOnce } from "src/utils/internal/listOnce";
import { listTrials } from "src/utils/internal/listTrials";
import { pickEntries } from "src/utils/internal/pickEntries";
import { readShape } from "src/utils/internal/readShape";
import { tellWrong } from "src/utils/internal/tellWrong";

/** Tells what is wrong or odd with a text in the code. It is the first translation, and has nothing to be compared with. `forms` is what i18next says for each number. */
export const createCodeJudge = (project: Project, forms: Entries) => {
  const { source: language, syntax } = project;
  const say = createSay(project, language, forms);
  const numbers = listNumbers(language);

  const judgeNumbers = (own: Shape) => {
    if (syntax === "i18next") {
      return judgeSameForm(own, { language, isSource: true });
    }

    return judgeForms(null, own, { language });
  };

  const judge = (message: Message): Remark[] => {
    const known = pickEntries(forms, message, syntax);

    const own = attempt(() =>
      addForms(
        readShape([message.text, ...known.values()].join("\n"), syntax),
        known,
      ),
    );

    if (own.isBroken) {
      return [tellWrong(own.reason)];
    }

    const said = attempt(() =>
      listTrials(own.value, numbers).map((trial) =>
        say(message, own.value, trial),
      ),
    );

    if (said.isBroken) {
      return [tellWrong(said.reason)];
    }

    return [
      ...judgeNumbers(own.value),
      ...judgeTwins(
        said.value.map((one) => ({ text: one, words: one })),
        { isSource: true },
      ),
      ...said.value.flatMap((one) =>
        judgeShown(one, { text: message.text, syntax }),
      ),
    ];
  };

  return (message: Message) => listOnce(judge(message));
};
