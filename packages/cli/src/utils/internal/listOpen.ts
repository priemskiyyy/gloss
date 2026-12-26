import type { Entries } from "src/types/Entries";
import type { Project } from "src/types/Project";
import { hasCount } from "src/utils/internal/hasCount";
import { listForms } from "src/utils/internal/listForms";

type Open = { entry: string; form: string | null };

/** What still needs words in a language: the text, or each form of a number where i18next chooses them. `entry` is the id for them. */
export const listOpen = (
  { id, text }: { id: string; text: string },
  {
    known,
    language,
    syntax,
  }: { known: Entries; language: string; syntax: Project["syntax"] },
): Open[] => {
  // Whoever wrote one text for every number meant it.
  if (known.has(id)) {
    return [];
  }

  if (!hasCount(text, syntax)) {
    return [{ entry: id, form: null }];
  }

  return listForms(language).flatMap((form) => {
    const entry = `${id}_${form}`;

    if (known.has(entry)) {
      return [];
    }

    return [{ entry, form }];
  });
};
