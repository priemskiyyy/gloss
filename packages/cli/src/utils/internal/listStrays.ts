import type { Entries } from "src/types/Entries";

/** The words in the files that belong to no text. `owners` says which entry belongs to which. */
export const listStrays = (
  catalogs: Map<string, Entries>,
  owners: Map<string, string>,
) =>
  [...catalogs].flatMap(([language, catalog]) =>
    [...catalog].flatMap(([id, words]) => {
      if (owners.has(id) || words.trim() === "") {
        return [];
      }

      return [{ id, language, words }];
    }),
  );
