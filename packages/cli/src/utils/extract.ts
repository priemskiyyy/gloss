import type { Project } from "src/types/Project";
import type { Report } from "src/types/Report";
import type { TextWords } from "src/types/TextWords";
import { collectTexts } from "src/utils/internal/collectTexts";
import { createFiles } from "src/utils/internal/createFiles";
import { formatCount } from "src/utils/internal/formatCount";
import { listLostWords } from "src/utils/internal/listLostWords";
import { mergeTexts } from "src/utils/internal/mergeTexts";

// A small app may well lose most of its texts in a day.
const FEW = 10;
// Nobody reads more, and --json has all of them.
const LISTED = 20;

const listWords = (
  all: TextWords[],
  describe: (id: string, languages: string) => string,
) => {
  const lines = all
    .slice(0, LISTED)
    .map(({ id, words }) =>
      describe(id, Object.keys(words).toSorted().join(", ")),
    );

  if (all.length <= LISTED) {
    return lines;
  }

  return [
    ...lines,
    `… and ${formatCount(all.length - LISTED, "more", "more")}, which --json lists`,
  ];
};

/** Reads the texts out of the code, and brings the files of all languages in line with them. */
export const extract = (
  project: Project,
  {
    languages = [],
    isPruning = false,
  }: {
    /** New ones, which get a file too. */
    languages?: string[];
    /** Whether translations may go that nobody asks for, or many at once. */
    isPruning?: boolean;
  } = {},
): Report => {
  const { hasKeys } = project;
  const files = createFiles(project);
  const { texts, problems } = collectTexts(project);
  const names = files.readNames();

  const before = {
    lock: files.readLock(),
    catalogs: files.readCatalogs(),
  };

  for (const language of languages) {
    if (!before.catalogs.has(language)) {
      before.catalogs.set(language, new Map());
    }
  }

  // A wrong folder in the config would throw every translation away.
  if (texts.size === 0 && before.lock.size > 0) {
    throw new Error(
      `There is no text in ${project.code}, and there were ${before.lock.size} the last time. Nothing was written.`,
    );
  }

  const after = mergeTexts({ project, texts, ...before, isPruning });
  const { lock, catalogs, origins, kept } = after;
  const followed = [...origins].filter(([id, origin]) => origin.id !== id);
  const taken = new Set(followed.map(([, origin]) => origin.id));
  const lost = listLostWords({ before, after, taken, texts });

  const fresh = [...lock.keys()].filter((id) => {
    const origin = origins.get(id);

    return origin === undefined || origin.isShared;
  });

  const gone = [...before.lock.keys()].filter(
    (id) => !lock.has(id) && !taken.has(id),
  );

  const changed = [...lock].flatMap(([id, { text }]) => {
    const origin = origins.get(id);

    if (origin === undefined) {
      return [];
    }

    // Without keys, the id says what the text means too.
    const [from, to] = hasKeys ? [origin.locked.text, text] : [origin.id, id];

    if (from === to) {
      return [];
    }

    return [{ id, from, to, isShared: origin.isShared }];
  });

  const json = {
    texts: texts.size,
    new: fresh,
    gone,
    changed,
    lost,
    kept,
    problems,
  };

  const lostWithText = lost.filter(({ id }) => gone.includes(id));
  const { size } = before.lock;
  const isMost = lostWithText.length > FEW && gone.length * 2 > size;

  // One of the texts that nobody can read may be the one that seems to be gone.
  const isDoubtful = isMost || (lostWithText.length > 0 && problems.length > 0);

  if (isDoubtful && !isPruning) {
    return {
      isFine: false,
      json: { isWritten: false, ...json },
      lines: [
        `Nothing was written, or the translations of ${lostWithText.length.toLocaleString("en")} of ${formatCount(size, "text")} would be lost:`,
        ...listWords(
          lostWithText,
          (id, languages) => `"${id}" has words in ${languages}`,
        ),
        ...problems,
        `${isMost ? `Is ${project.code} the right folder? ` : ""}"gloss extract --prune" lets them go.`,
      ],
    };
  }

  files.write({ lock, catalogs, names });

  return {
    isFine: problems.length === 0,
    json: { isWritten: true, ...json },
    lines: [
      [
        formatCount(texts.size, "text"),
        formatCount(fresh.length, "new", "new"),
        formatCount(gone.length, "gone", "gone"),
      ].join(", "),
      ...problems,
      ...changed.map(({ from, to, isShared }) => {
        if (isShared) {
          return `"${to}" begins with the translations of "${from}", and they wait for a look`;
        }

        return `"${from}" is now "${to}", and its translations wait for a look`;
      }),
      ...listWords(
        lost,
        (id, languages) => `"${id}" lost its words in ${languages}`,
      ),
      ...listWords(
        kept,
        (id, languages) =>
          `"${id}" has words in ${languages}, and no text in the code`,
      ),
      ...(kept.length > 0
        ? ['They stay. "gloss extract --prune" takes them out.']
        : []),
    ],
  };
};
