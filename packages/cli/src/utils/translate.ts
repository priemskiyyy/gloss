import type { Gap } from "src/types/Gap";
import type { Model } from "src/types/Model";
import type { Project } from "src/types/Project";
import type { Report } from "src/types/Report";
import type { Task } from "src/types/Task";
import { acceptWords } from "src/utils/internal/acceptWords";
import { askModel } from "src/utils/internal/askModel";
import { collectTexts } from "src/utils/internal/collectTexts";
import { createFiles } from "src/utils/internal/createFiles";
import { formatCount } from "src/utils/internal/formatCount";
import { getReason } from "src/utils/internal/getReason";
import { listGaps } from "src/utils/internal/listGaps";
import { requireFresh } from "src/utils/internal/requireFresh";
import { requireLanguages } from "src/utils/internal/requireLanguages";
import { saveWords } from "src/utils/internal/saveWords";
import { splitGaps } from "src/utils/internal/splitGaps";

type Translated = { translated: number; open: Gap[] };

const formatOpen = (
  language: string,
  { asked: { id, refused } }: Gap,
): string => {
  if (refused === null) {
    return `${language}  ${JSON.stringify(id)}  got no answer`;
  }

  const { words, reasons } = refused;

  return `${language}  ${JSON.stringify(id)}  ${JSON.stringify(words)}  was refused: ${reasons.join(", ")}`;
};

const listen = async (model: Model, task: Task) => {
  try {
    return await askModel(model, task);
  } catch (error) {
    throw new Error(
      `The model failed for "${task.to}", and what it wrote before is kept: ${getReason(error)}`,
      { cause: error },
    );
  }
};

/** Asks the model for whatever is missing. What it wrote is said aloud before it is taken, and then waits for a person. */
export const translate = async (
  project: Project,
  languages: string[],
): Promise<Report> => {
  const { source, syntax, model, batch } = project;

  if (model === undefined) {
    throw new Error(
      'Nobody can translate yet. Give gloss.config.ts a "model", for example with createModel.',
    );
  }

  const files = createFiles(project);
  const lock = files.readLock();
  const catalogs = files.readCatalogs();
  const forms = catalogs.get(source) ?? new Map<string, string>();
  const report = new Map<string, Translated>();

  requireFresh(collectTexts(project).texts, lock);

  for (const [language, catalog] of requireLanguages(catalogs, languages)) {
    // Whoever writes the code writes the forms of its own language too.
    if (language === source) {
      continue;
    }

    const done: Translated = { translated: 0, open: [] };

    const ask = async (gaps: Gap[]) => {
      const answers = await listen(model, {
        from: source,
        to: language,
        syntax,
        texts: gaps.map(({ asked }) => asked),
      });

      const { accepted, open } = acceptWords(project, {
        language,
        catalog,
        forms,
        gaps,
        answers,
      });

      // At once, as the next question may fail and every answer costs money.
      done.translated += saveWords(project, { language, accepted });

      return open;
    };

    report.set(language, done);

    for (const piece of splitGaps(
      listGaps(lock, { catalog, language, syntax }),
      batch,
    )) {
      const open = await ask(piece);

      done.open.push(...(open.length === 0 ? [] : await ask(open)));
    }
  }

  return {
    isFine: [...report.values()].every(({ open }) => open.length === 0),
    json: {
      languages: Object.fromEntries(
        [...report].map(([language, { translated, open }]) => [
          language,
          {
            translated,
            open: open.map(({ asked: { id, refused } }) => ({ id, refused })),
          },
        ]),
      ),
    },
    lines: [...report].flatMap(([language, { translated, open }]) => [
      translated === 0
        ? `${language}  nothing new`
        : `${language}  ${formatCount(translated, "text")} translated, waiting for a look`,
      ...open.map((gap) => formatOpen(language, gap)),
    ]),
  };
};
