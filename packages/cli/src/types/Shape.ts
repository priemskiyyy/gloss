import type { ValueKind } from "src/types/ValueKind";

/** What a text needs, and which forms it has. */
export type Shape = {
  values: Map<string, ValueKind>;
  tags: Set<string>;
  /** The arms of each `select`. */
  arms: Map<string, Set<string>>;
  /** The forms of each `plural`: `one`, `few`, `=0`. */
  forms: Map<string, Set<string>>;
};
