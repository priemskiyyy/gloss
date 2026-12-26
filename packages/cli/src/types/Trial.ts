import type { Values } from "@priemskiyyy/gloss";

/** One set of values that a text is said with. */
export type Trial = {
  /** The number that this is about, and `counted` is its name. Every other number of the text is always the same, so that nobody takes one for the other. */
  count: number;
  /** `null` when the text has no number. */
  counted: string | null;
  /** Which arm of each `select` is taken. */
  arms: string;
  values: Values;
};
