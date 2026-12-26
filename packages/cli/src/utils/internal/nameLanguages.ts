import { nameLanguage } from "@priemskiyyy/gloss/tools";
import type { Names } from "src/types/Names";
import { compareNames } from "src/utils/internal/compareNames";

/** What each language is called in each language. A name stays as it is, as every version of Node has other ideas, and somebody may have written a better one. */
export const nameLanguages = (
  source: string,
  { languages, names }: { languages: string[]; names: Names },
) => {
  const all = [
    source,
    ...languages.filter((language) => language !== source).sort(compareNames),
  ];

  const readName = (language: string, inside: string) => {
    const name = names.get(language)?.[inside];

    if (typeof name === "string") {
      return name;
    }

    return nameLanguage(language, inside);
  };

  return all.map((language): [string, { [inside: string]: string }] => [
    language,
    Object.fromEntries(
      all.map((inside) => [inside, readName(language, inside)]),
    ),
  ]);
};
