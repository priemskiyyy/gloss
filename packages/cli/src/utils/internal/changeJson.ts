import { existsSync, readFileSync } from "node:fs";
import type { FileChange } from "src/types/FileChange";

const isSame = (words: string, json: string) => {
  const held: unknown = JSON.parse(words);

  return JSON.stringify(held) === json;
};

/** What to write into a file so that it holds these entries. Nothing, when it does already: a formatter may have its own idea of where a line ends, and the two would take turns. */
export const changeJson = (
  file: string,
  entries: Iterable<[string, unknown], unknown, unknown>,
): FileChange[] => {
  const value = Object.fromEntries(entries);

  if (
    existsSync(file) &&
    isSame(readFileSync(file, "utf8"), JSON.stringify(value))
  ) {
    return [];
  }

  return [{ file, words: `${JSON.stringify(value, null, 2)}\n` }];
};
