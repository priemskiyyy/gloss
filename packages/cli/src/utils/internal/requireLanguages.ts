import type { Entries } from "src/types/Entries";
import { quoteAll } from "src/utils/internal/quoteAll";

/** The files of these languages, or of all when none is named. It throws when one has no file. */
export const requireLanguages = (
  catalogs: Map<string, Entries>,
  languages: string[],
) => {
  const strange = languages.filter((language) => !catalogs.has(language));

  if (strange.length > 0) {
    throw new Error(
      `There is no file for ${quoteAll(strange)}. "gloss add ${strange.join(" ")}" makes one.`,
    );
  }

  return [...catalogs].filter(
    ([language]) => languages.length === 0 || languages.includes(language),
  );
};
