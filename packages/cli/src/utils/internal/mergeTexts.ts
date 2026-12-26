import type { Entries } from "src/types/Entries";
import type { FoundText } from "src/types/FoundText";
import type { Lock } from "src/types/Lock";
import type { LockedText } from "src/types/LockedText";
import type { Origin } from "src/types/Origin";
import type { Project } from "src/types/Project";
import { compareNames } from "src/utils/internal/compareNames";
import { followTexts } from "src/utils/internal/followTexts";
import { groupWords } from "src/utils/internal/groupWords";
import { hasCount } from "src/utils/internal/hasCount";
import { joinWords } from "src/utils/internal/joinWords";
import { listEntries } from "src/utils/internal/listEntries";
import { listOpen } from "src/utils/internal/listOpen";
import { listStrays } from "src/utils/internal/listStrays";
import { mapOwners } from "src/utils/internal/mapOwners";
import { takeWords } from "src/utils/internal/takeWords";

type Given = {
  project: Project;
  texts: Map<string, FoundText>;
  lock: Lock;
  catalogs: Map<string, Entries>;
  /** Whether words that no text asks for may go. */
  isPruning: boolean;
};

/** What the lock knows about each text, also when that had another id. */
const createFindOrigin = ({ texts, lock }: Given) => {
  const matches = followTexts(
    [...texts].flatMap(([id, found]) => {
      if (lock.has(id)) {
        return [];
      }

      return [{ id, ...found }];
    }),
    [...lock].map(([id, { text, at }]) => ({
      id,
      text,
      files: at,
      isGone: !texts.has(id),
    })),
  );

  return (id: string): Origin | undefined => {
    const { id: old, isShared } = matches.get(id) ?? { id, isShared: false };
    const locked = lock.get(old);

    if (locked === undefined) {
      return undefined;
    }

    return { id: old, locked, isShared };
  };
};

const describe = (
  { text, notes, files }: FoundText,
  review: [language: string, words: string][],
): LockedText => ({
  text,
  ...(notes.length > 0 && { note: notes.join(" / ") }),
  at: files.toSorted(compareNames),
  ...(review.length > 0 && { review: Object.fromEntries(review) }),
});

/** Brings the files in line with the code. Translations come along with a text that changed a little, and then wait for somebody to look. */
export const mergeTexts = (given: Given) => {
  const { project, texts, catalogs, isPruning } = given;
  const { source, syntax } = project;
  const findOrigin = createFindOrigin(given);
  const lock: Lock = new Map();
  const next = new Map<string, Entries>();
  const origins = new Map<string, Origin>();

  for (const language of catalogs.keys()) {
    next.set(language, new Map());
  }

  const sorted = [...texts].sort(([one], [other]) => compareNames(one, other));

  for (const [id, found] of sorted) {
    const { text } = found;
    const origin = findOrigin(id);
    const review: [language: string, words: string][] = [];

    if (origin !== undefined) {
      origins.set(id, origin);
    }

    for (const [language, catalog] of catalogs) {
      // The code holds what the source says, but for the forms of i18next.
      if (language === source && !hasCount(text, syntax)) {
        continue;
      }

      const { known, needsLook } = takeWords(
        { id, text, origin },
        { project, language, catalog },
      );

      const open = new Set(
        listOpen({ id, text }, { known, language, syntax }).map(
          ({ entry }) => entry,
        ),
      );

      if (needsLook) {
        review.push([language, joinWords(known)]);
      }

      const entries = listEntries({ id, text }, syntax).filter(
        (entry) => known.has(entry) || open.has(entry),
      );

      for (const entry of entries) {
        next.get(language)?.set(entry, known.get(entry) ?? "");
      }
    }

    lock.set(id, describe(found, review));
  }

  const owners = new Map([
    ...mapOwners(texts, syntax),
    ...mapOwners(given.lock, syntax),
  ]);

  // Gloss never saw a text for these, so it cannot know that they may go.
  const kept = isPruning ? [] : listStrays(catalogs, owners);

  for (const { id, language, words } of kept) {
    next.get(language)?.set(id, words);
  }

  return { lock, catalogs: next, origins, owners, kept: groupWords(kept) };
};
