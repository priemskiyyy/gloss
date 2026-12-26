import type { ReadTags } from "src/types/internal/ReadTags";

/** The names of the tags in a text. */
export type TagsOf<Text extends string> =
  ReadTags<Text> extends infer Result
    ? Result extends { tags: infer Names extends string }
      ? Names
      : never
    : never;
