import type { Message } from "@priemskiyyy/gloss";
import type { Entries } from "src/types/Entries";
import type { Project } from "src/types/Project";
import { listEntries } from "src/utils/internal/listEntries";

/** What a file says for one text. Entries that nobody filled are left out. */
export const pickEntries = (
  catalog: Entries,
  message: Message,
  syntax: Project["syntax"],
): Entries =>
  new Map(
    listEntries(message, syntax).flatMap((entry) => {
      const words = catalog.get(entry) ?? "";

      if (words.trim() === "") {
        return [];
      }

      return [[entry, words]];
    }),
  );
