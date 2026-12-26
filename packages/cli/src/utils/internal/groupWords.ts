import type { TextWords } from "src/types/TextWords";
import { compareNames } from "src/utils/internal/compareNames";

type Entry = { id: string; language: string; words: string };

/** Puts together what all languages say for the same id. */
export const groupWords = (said: Entry[]): TextWords[] =>
  [...Map.groupBy(said, ({ id }) => id)]
    .sort(([one], [other]) => compareNames(one, other))
    .map(([id, group]) => ({
      id,
      words: Object.fromEntries(
        [...Map.groupBy(group, ({ language }) => language)].map(
          ([language, own]) => [
            language,
            own.map(({ words }) => words).join("\n"),
          ],
        ),
      ),
    }));
