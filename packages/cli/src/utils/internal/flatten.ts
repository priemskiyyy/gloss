import type { Entries } from "src/types/Entries";
import { isRecord } from "src/utils/internal/isRecord";

/** Reads what a file of a language holds. i18next puts groups into each other, and Gloss reads them as `Cart.title`. */
export const flatten = (file: unknown, group = ""): Entries => {
  if (!isRecord(file)) {
    throw new Error("holds no object with texts");
  }

  return new Map(
    Object.entries(file).flatMap(([name, words]) => {
      if (typeof words === "string") {
        return [[group + name, words]];
      }

      return [...flatten(words, `${group}${name}.`)];
    }),
  );
};
