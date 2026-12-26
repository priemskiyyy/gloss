import type { Entries } from "src/types/Entries";

/** What a text means in one place or in several: the keys that it had there, and the words that they share. */
export type Sense = {
  keys: string[];
  /** For each language, with the ids cut down to the form of a number: `_few`, or nothing. */
  words: Map<string, Entries>;
};
