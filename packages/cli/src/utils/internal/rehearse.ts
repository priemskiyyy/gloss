import type { createSayer } from "@priemskiyyy/gloss/tools";
import type { Entries } from "src/types/Entries";
import type { Lock } from "src/types/Lock";
import type { Project } from "src/types/Project";
import type { Rehearsal } from "src/types/Rehearsal";
import { addForms } from "src/utils/internal/addForms";
import { attempt } from "src/utils/internal/attempt";
import { createShape } from "src/utils/internal/createShape";
import { listNumbers } from "src/utils/internal/listNumbers";
import { listTags } from "src/utils/internal/listTags";
import { listTrials } from "src/utils/internal/listTrials";
import { pickEntries } from "src/utils/internal/pickEntries";
import { readShape } from "src/utils/internal/readShape";
import { showsCode } from "src/utils/internal/showsCode";

/** Reads what every text needs, and how it looks with values that surprise nobody. `say` speaks the language of the code. */
export const rehearse = (
  lock: Lock,
  {
    source,
    forms,
    syntax,
    say,
  }: {
    source: string;
    forms: Entries;
    syntax: Project["syntax"];
    say: Awaited<ReturnType<typeof createSayer>>;
  },
): Rehearsal[] => {
  const readNeeds = (id: string, text: string) => {
    const known = pickEntries(forms, { id, text }, syntax);

    const shape = attempt(() =>
      addForms(readShape([text, ...known.values()].join("\n"), syntax), known),
    );

    // `gloss check` tells that it is broken. Here it only must not break anything else.
    if (shape.isBroken) {
      return createShape().shape;
    }

    return shape.value;
  };

  const numbers = listNumbers(source);

  return [...lock].map(([id, { text }]) => {
    const message = { id, text };
    const needs = readNeeds(id, text);

    return {
      message,
      needs,
      showsCode: listTrials(needs, numbers).some(({ values }) =>
        showsCode(say(message, { ...listTags(needs), ...values }).words, {
          values,
          tags: needs.tags,
        }),
      ),
    };
  });
};
