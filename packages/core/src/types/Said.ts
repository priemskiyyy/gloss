import type { TagsOf } from "src/types/internal/TagsOf";

/** What `t` gives. A text without tags is a string. With tags it is whatever the tags give. */
export type Said<Text extends string, Node> = [TagsOf<Text>] extends [never]
  ? string
  : Node;
