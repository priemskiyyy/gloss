import type { Message } from "@priemskiyyy/gloss";
import type { Entries } from "src/types/Entries";
import type { Project } from "src/types/Project";
import type { Sense } from "src/types/Sense";
import { pickEntries } from "src/utils/internal/pickEntries";

/** What every language says under one key. */
export const readSense = (
  { id: key, text }: Message,
  {
    catalogs,
    syntax,
  }: { catalogs: Map<string, Entries>; syntax: Project["syntax"] },
): Sense => ({
  keys: [key],
  words: new Map(
    [...catalogs].flatMap(([language, catalog]): [string, Entries][] => {
      const known = pickEntries(catalog, { id: key, text }, syntax);

      if (known.size === 0) {
        return [];
      }

      return [
        [
          language,
          new Map(
            [...known].map(([entry, words]) => [
              entry.slice(key.length),
              words,
            ]),
          ),
        ],
      ];
    }),
  ),
});
