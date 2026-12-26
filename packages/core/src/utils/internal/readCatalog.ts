import type { Catalog } from "src/types/Catalog";
import { isBlank } from "src/utils/common/isBlank";
import { isRecord } from "src/utils/common/isRecord";

const createFailure = () => new TypeError("It holds no object with texts");

type Entry = [id: string, words: string];

/** The texts of a file. A group in it, as many apps have them, is a key with a dot. */
const listTexts = (group: { [name: string]: unknown }, path = ""): Entry[] =>
  Object.entries(group).flatMap(([name, words]) => {
    const id = path + name;

    if (isRecord(words)) {
      return listTexts(words, `${id}.`);
    }

    if (typeof words !== "string") {
      return [];
    }

    return [[id, words]];
  });

/** Reads what a file holds: a catalog, or a module with one. An entry without words is one that nobody translated yet. */
export const readCatalog = (file: unknown): Catalog => {
  if (!isRecord(file)) {
    throw createFailure();
  }

  // A module, unless somebody wrote a text called "default".
  if ("default" in file && typeof file["default"] !== "string") {
    return readCatalog(file["default"]);
  }

  const texts = listTexts(file);

  // `{ statusCode: 404 }` is what a server says when there is no file.
  if (texts.length === 0 && Object.keys(file).length > 0) {
    throw createFailure();
  }

  return Object.fromEntries(texts.filter(([, words]) => !isBlank(words)));
};
