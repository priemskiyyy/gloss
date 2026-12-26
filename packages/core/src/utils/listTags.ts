import { names } from "src/utils/internal/names";

const TAG = new RegExp(`<(${names.tag})(?:\\s[^<>]*)?/?>`, "g");

/** The names of the tags that begin in these words. For tools that look at translations. */
export const listTags = (words: string) => [
  ...new Set(Array.from(words.matchAll(TAG), ([, name = ""]) => name)),
];
