import type { Entries } from "src/types/Entries";
import type { Lock } from "src/types/Lock";
import type { Project } from "src/types/Project";
import type { Report } from "src/types/Report";
import { extract } from "src/utils/extract";
import { collectTexts } from "src/utils/internal/collectTexts";
import { createFiles } from "src/utils/internal/createFiles";
import { formatCount } from "src/utils/internal/formatCount";
import { listStrays } from "src/utils/internal/listStrays";
import { mapOwners } from "src/utils/internal/mapOwners";
import { quoteAll } from "src/utils/internal/quoteAll";
import { readCode } from "src/utils/internal/readCode";
import { requireFresh } from "src/utils/internal/requireFresh";
import { rewriteCalls } from "src/utils/internal/rewriteCalls";
import { unkeyFiles } from "src/utils/internal/unkeyFiles";
import { unkeyTexts } from "src/utils/internal/unkeyTexts";

/** The entries that i18next puts another text into, by its key. */
const listNested = (lock: Lock, catalogs: Map<string, Entries>) => [
  ...new Set(
    [
      ...[...lock].map(([id, { text }]): [string, string] => [id, text]),
      ...[...catalogs.values()].flatMap((catalog) => [...catalog]),
    ].flatMap(([id, words]) => {
      if (!words.includes("$t(")) {
        return [];
      }

      return [id];
    }),
  ),
];

/** Takes the keys out of the code, and the translations along. One text that a language says in two ways becomes two meanings. */
export const keyless = (project: Project): Report => {
  const { syntax, hasKeys } = project;

  if (!hasKeys) {
    throw new Error(
      'There are no keys, as gloss.config.ts has no "keys: true".',
    );
  }

  const files = createFiles(project);
  const lock = files.readLock();
  const catalogs = files.readCatalogs();
  const { texts, problems } = collectTexts(project);

  requireFresh(texts, lock);

  if (problems.length > 0) {
    throw new Error(
      `Repair these first. Nothing was written.\n\n${problems.join("\n")}`,
    );
  }

  const strays = listStrays(catalogs, mapOwners(lock, syntax));

  if (strays.length > 0) {
    throw new Error(
      `Nothing was written, as no text in the code asks for ${quoteAll([...new Set(strays.map(({ id }) => id))])}. "gloss extract --prune" takes such words out.`,
    );
  }

  const nested = listNested(lock, catalogs);

  if (syntax === "i18next" && nested.length > 0) {
    throw new Error(
      `Nothing was written, as $t(…) asks for a key that goes away. Write the words out in ${quoteAll(nested)}.`,
    );
  }

  const code = readCode(project);
  const unkeyed = unkeyTexts(lock, { catalogs, syntax });
  const next = unkeyFiles(unkeyed, { lock, catalogs, syntax });

  const byKey = new Map(
    unkeyed.flatMap((one) => one.keys.map((key) => [key, one])),
  );

  const others = code.flatMap(({ path: file, words, calls }) => {
    const rewritten = rewriteCalls(words, { calls, byKey });

    if (rewritten === words) {
      return [];
    }

    return [{ file, words: rewritten }];
  });

  files.write({ ...next, others });
  extract({ ...project, hasKeys: false });

  const calls = code.flatMap((file) => file.calls).length;

  const meanings = [...Map.groupBy(unkeyed, ({ text }) => text)].flatMap(
    ([text, group]) => {
      const names = group.flatMap(({ meaning }) => meaning ?? []);

      if (names.length === 0) {
        return [];
      }

      return [{ text, meanings: names }];
    },
  );

  return {
    isFine: true,
    json: { calls, texts: next.lock.size, meanings },
    lines: [
      `${formatCount(calls, "call")}, ${formatCount(lock.size, "key")}, ${formatCount(next.lock.size, "text")} left`,
      ...meanings.map(
        ({ text, meanings: names }) =>
          `${JSON.stringify(text)} means ${quoteAll(names)}, so it is t.as(…) now`,
      ),
      'Now take "keys: true" out of gloss.config.ts and out of your Gloss.',
    ],
  };
};
