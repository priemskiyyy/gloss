import type { Message } from "@priemskiyyy/gloss";
import type { Entries } from "src/types/Entries";
import type { Project } from "src/types/Project";
import { hasCount } from "src/utils/internal/hasCount";

/** Gives the words of one text to another. */
export const renameEntries = (
  entries: Entries,
  {
    from,
    to: { id, text },
    syntax,
  }: { from: string; to: Message; syntax: Project["syntax"] },
): Entries => {
  if (hasCount(text, syntax)) {
    return new Map(
      [...entries].map(([entry, words]) => [
        id + entry.slice(from.length),
        words,
      ]),
    );
  }

  // A text that lost its number keeps one of the forms: the last one, which is `other` where somebody wrote it.
  return new Map([...entries.values()].slice(-1).map((words) => [id, words]));
};
