import type { Entries } from "src/types/Entries";
import type { Lock } from "src/types/Lock";
import type { Project } from "src/types/Project";
import type { Unkeyed } from "src/types/Unkeyed";
import { isWaiting } from "src/utils/internal/isWaiting";
import { joinWords } from "src/utils/internal/joinWords";
import { pickEntries } from "src/utils/internal/pickEntries";

/** Moves the translations from the keys to the texts. Words wait only for a look when nobody looked at them under any key. */
export const unkeyFiles = (
  unkeyed: Unkeyed[],
  {
    lock,
    catalogs,
    syntax,
  }: {
    lock: Lock;
    catalogs: Map<string, Entries>;
    syntax: Project["syntax"];
  },
) => {
  const next = new Map<string, Entries>();

  for (const language of catalogs.keys()) {
    next.set(language, new Map());
  }

  const move = (
    { id, text, keys }: Unkeyed,
    language: string,
    catalog: Entries,
  ) => {
    const waits = new Map<string, boolean>();

    for (const key of keys) {
      const known = pickEntries(catalog, { id: key, text }, syntax);
      const words = joinWords(known);
      const isNew = isWaiting(lock.get(key), language, words);

      for (const [entry, own] of known) {
        next.get(language)?.set(id + entry.slice(key.length), own);
      }

      if (known.size > 0) {
        waits.set(words, isNew && waits.get(words) !== false);
      }
    }

    return [...waits].flatMap(([words, isNew]): [string, string][] => {
      if (!isNew) {
        return [];
      }

      return [[language, words]];
    });
  };

  const nextLock: Lock = new Map(
    unkeyed.map((one) => {
      const review = [...catalogs].flatMap(([language, catalog]) =>
        move(one, language, catalog),
      );

      return [
        one.id,
        { text: one.text, at: [], review: Object.fromEntries(review) },
      ];
    }),
  );

  return { lock: nextLock, catalogs: next };
};
