import type { Entries } from "src/types/Entries";
import type { Origin } from "src/types/Origin";
import type { Project } from "src/types/Project";
import { isWaiting } from "src/utils/internal/isWaiting";
import { joinWords } from "src/utils/internal/joinWords";
import { pickEntries } from "src/utils/internal/pickEntries";
import { renameEntries } from "src/utils/internal/renameEntries";

/** The words that a language has for a text, and whether somebody should look at them. */
export const takeWords = (
  {
    id,
    text,
    origin,
  }: { id: string; text: string; origin: Origin | undefined },
  {
    project: { syntax, hasKeys },
    language,
    catalog,
  }: { project: Project; language: string; catalog: Entries },
): { known: Entries; needsLook: boolean } => {
  const own = pickEntries(catalog, { id, text }, syntax);

  if (origin === undefined) {
    return { known: own, needsLook: false };
  }

  const { locked, isShared } = origin;
  const isMoved = origin.id !== id;

  // Somebody was quicker, and wrote it for the new text already.
  if (isMoved && own.size > 0) {
    return { known: own, needsLook: false };
  }

  const old = pickEntries(
    catalog,
    { id: origin.id, text: locked.text },
    syntax,
  );

  if (old.size === 0) {
    return { known: old, needsLook: false };
  }

  return {
    known: renameEntries(old, { from: origin.id, to: { id, text }, syntax }),
    needsLook:
      locked.text !== text ||
      isShared ||
      // Without keys, only another meaning gives the same text another id.
      (isMoved && !hasKeys) ||
      isWaiting(locked, language, joinWords(old)),
  };
};
