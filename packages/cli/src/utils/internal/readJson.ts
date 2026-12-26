import { existsSync, readFileSync } from "node:fs";
import { findTwice } from "src/utils/internal/findTwice";
import { getReason } from "src/utils/internal/getReason";

/** Reads a file that Gloss wrote, or `{}` when there is none. After a merge it may hold anything, so an error says which file it is. */
export const readJson = <Value>(
  file: string,
  parse: (json: unknown) => Value,
) => {
  const words = existsSync(file) ? readFileSync(file, "utf8") : "{}";

  try {
    const value = parse(JSON.parse(words));
    const twice = findTwice(words);

    if (twice !== undefined) {
      throw new Error(`holds "${twice}" twice`);
    }

    return value;
  } catch (error) {
    throw new Error(`${file} cannot be read: ${getReason(error)}`, {
      cause: error,
    });
  }
};
