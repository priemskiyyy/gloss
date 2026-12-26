import type { Entries } from "src/types/Entries";
import type { Gap } from "src/types/Gap";
import type { Lock } from "src/types/Lock";
import type { Project } from "src/types/Project";
import { listOpen } from "src/utils/internal/listOpen";
import { pickEntries } from "src/utils/internal/pickEntries";

/** Everything that a language has no words for yet. */
export const listGaps = (
  lock: Lock,
  {
    catalog,
    language,
    syntax,
  }: { catalog: Entries; language: string; syntax: Project["syntax"] },
): Gap[] =>
  [...lock].flatMap(([id, { text, note = null, at }]) => {
    const message = { id, text };
    const known = pickEntries(catalog, message, syntax);

    return listOpen(message, { known, language, syntax }).map(
      ({ entry, form }) => ({
        message,
        asked: { id: entry, text, form, note, files: at, refused: null },
      }),
    );
  });
