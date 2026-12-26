import type { Message } from "@priemskiyyy/gloss";
import type { Project } from "src/types/Project";
import { forms } from "src/utils/internal/forms";
import { hasCount } from "src/utils/internal/hasCount";

/** Every id under which a language may keep the words of a text. i18next has one for each form of a number too. */
export const listEntries = (
  { id, text }: Message,
  syntax: Project["syntax"],
) => {
  // Without a number, `reason_other` is another text than `reason`.
  if (!hasCount(text, syntax)) {
    return [id];
  }

  return [id, ...forms.map((form) => `${id}_${form}`)];
};
