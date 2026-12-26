import type { Project } from "src/types/Project";
import { extract } from "src/utils/extract";
import { readLanguage } from "src/utils/internal/readLanguage";

/** Makes a file for each of these languages, with every text of the code in it. */
export const addLanguages = (project: Project, written: string[]) => {
  const { source, syntax } = project;
  const languages = written.map(readLanguage);

  if (syntax === "icu" && languages.includes(source)) {
    throw new Error(
      `"${source}" is the language of the texts in the code, so it needs no file.`,
    );
  }

  return extract(project, { languages });
};
