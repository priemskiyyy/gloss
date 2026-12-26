import { existsSync } from "node:fs";
import path from "node:path";
import type { Entries } from "src/types/Entries";
import type { FileChange } from "src/types/FileChange";
import type { Lock } from "src/types/Lock";
import type { Names } from "src/types/Names";
import type { Project } from "src/types/Project";
import { changeJson } from "src/utils/internal/changeJson";
import { flatten } from "src/utils/internal/flatten";
import { listLanguages } from "src/utils/internal/listLanguages";
import { nameLanguages } from "src/utils/internal/nameLanguages";
import { parseLock } from "src/utils/internal/parseLock";
import { parseNames } from "src/utils/internal/parseNames";
import { readJson } from "src/utils/internal/readJson";
import { writeFiles } from "src/utils/internal/writeFiles";

/** The files that Gloss keeps next to the languages. */
export const createFiles = (project: Project) => {
  const { catalogs: folder, source, syntax } = project;
  const getFile = (name: string) => path.join(folder, `${name}.json`);

  const listCatalogs = () => {
    // i18next keeps the forms of the source in a file too, for those who want them.
    if (syntax === "i18next" && existsSync(getFile(source))) {
      return [source, ...listLanguages(project)];
    }

    return listLanguages(project);
  };

  return {
    readCatalogs: () =>
      new Map(
        listCatalogs().map((language) => [
          language,
          readJson(getFile(language), (file) => flatten(file)),
        ]),
      ),
    readLock: () => readJson(getFile("gloss.lock"), parseLock),
    readNames: () => readJson(getFile("languages"), parseNames),
    /** Writes what changed of these, and all of it or nothing. */
    write: ({
      lock,
      catalogs,
      names,
      others = [],
    }: {
      lock: Lock;
      catalogs: Map<string, Entries>;
      /** The names that are known already. Without them, that file stays as it is. */
      names?: Names;
      /** Files elsewhere that only fit to these. */
      others?: FileChange[];
    }) => {
      const languages = [...catalogs.keys()];

      writeFiles([
        ...others,
        ...changeJson(getFile("gloss.lock"), lock),
        ...[...catalogs].flatMap(([language, entries]) =>
          changeJson(getFile(language), entries),
        ),
        ...(names === undefined
          ? []
          : changeJson(
              getFile("languages"),
              nameLanguages(source, { languages, names }),
            )),
      ]);
    },
  };
};
