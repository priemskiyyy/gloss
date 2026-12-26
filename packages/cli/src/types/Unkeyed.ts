/** A text that several keys had, and the id that it gets without them. */
export type Unkeyed = {
  id: string;
  text: string;
  /** Tells it from the same text with other translations. `null` when there is no other. */
  meaning: string | null;
  keys: string[];
};
