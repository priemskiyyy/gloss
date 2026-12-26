import type { Lock } from "src/types/Lock";
import type { Project } from "src/types/Project";
import type { Report } from "src/types/Report";
import { createFiles } from "src/utils/internal/createFiles";
import { formatCount } from "src/utils/internal/formatCount";
import { requireLanguages } from "src/utils/internal/requireLanguages";

/** Somebody looked, and the words are fine as they are. Without texts it is about all that wait in this language. */
export const approve = (
  project: Project,
  { language, texts }: { language: string; texts: string[] },
): Report => {
  const files = createFiles(project);
  const lock = files.readLock();
  const next: Lock = new Map();
  const approved: string[] = [];

  const catalogs = files.readCatalogs();

  requireLanguages(catalogs, [language]);

  for (const [id, before] of lock) {
    const { review = {}, ...locked } = before;
    const { [language]: words, ...others } = review;

    const isNamed =
      texts.length === 0 || texts.includes(id) || texts.includes(locked.text);

    if (words === undefined || !isNamed) {
      next.set(id, before);
      continue;
    }

    approved.push(id);
    next.set(id, {
      ...locked,
      ...(Object.keys(others).length > 0 && { review: others }),
    });
  }

  const strange = texts.filter(
    (text) =>
      !approved.some((id) => id === text || lock.get(id)?.text === text),
  );

  files.write({ lock: next, catalogs });

  return {
    isFine: strange.length === 0,
    json: { approved, unknown: strange },
    lines: [
      `${formatCount(approved.length, "text")} approved`,
      ...strange.map((text) => `"${text}" does not wait for anybody`),
    ],
  };
};
