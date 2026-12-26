import type { Shape } from "src/types/Shape";

/** For each tag of a text a function that gives only the words in it. */
export const listTags = ({ tags }: Shape) =>
  Object.fromEntries([...tags].map((tag) => [tag, (words: string) => words]));
