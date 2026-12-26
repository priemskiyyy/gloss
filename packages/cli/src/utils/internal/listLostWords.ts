import type { Entries } from "src/types/Entries";
import type { FoundText } from "src/types/FoundText";
import { groupWords } from "src/utils/internal/groupWords";

/** The words that were in the files and are not any more, and that no other text took. */
export const listLostWords = ({
  before,
  after,
  taken,
  texts,
}: {
  before: { catalogs: Map<string, Entries> };
  after: { catalogs: Map<string, Entries>; owners: Map<string, string> };
  /** The ids whose words went along with another text. */
  taken: Set<string>;
  texts: Map<string, FoundText>;
}) =>
  groupWords(
    [...before.catalogs].flatMap(([language, catalog]) => {
      const left = after.catalogs.get(language);

      return [...catalog].flatMap(([entry, words]) => {
        const id = after.owners.get(entry) ?? entry;

        if (words.trim() === "" || left?.has(id) || left?.has(entry)) {
          return [];
        }

        if (taken.has(id)) {
          return [];
        }

        // The file of the source said the same as the code.
        if (texts.get(id)?.text === words) {
          return [];
        }

        return [{ id, language, words }];
      });
    }),
  );
