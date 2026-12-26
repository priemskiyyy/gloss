import type { Accepted } from "src/types/Accepted";
import type { Project } from "src/types/Project";
import { createFiles } from "src/utils/internal/createFiles";
import { joinWords } from "src/utils/internal/joinWords";
import { pickEntries } from "src/utils/internal/pickEntries";

/** Adds the words of a model to the files as they are now, marks them for a look, and says how many it added. While the model was thinking, somebody may have written better ones, or run another command. */
export const saveWords = (
  project: Project,
  { language, accepted }: { language: string; accepted: Accepted[] },
) => {
  const { syntax } = project;
  const files = createFiles(project);
  const lock = files.readLock();
  const catalogs = files.readCatalogs();
  const catalog = catalogs.get(language);

  let added = 0;

  for (const { message, words } of accepted) {
    const locked = lock.get(message.id);

    if (!catalog || locked?.text !== message.text) {
      continue;
    }

    const known = pickEntries(catalog, message, syntax);
    const fresh = [...words].filter(([entry]) => !known.has(entry));

    // One text for all numbers is an answer to each form.
    if (known.has(message.id) || fresh.length === 0) {
      continue;
    }

    added += fresh.length;

    for (const [entry, own] of fresh) {
      catalog.set(entry, own);
    }

    locked.review = {
      ...locked.review,
      [language]: joinWords(pickEntries(catalog, message, syntax)),
    };
  }

  files.write({ lock, catalogs });

  return added;
};
