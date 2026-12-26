import type { Trial } from "src/types/Trial";

/** What people see in one trial, and what is wrong with it. */
export type Said = {
  trial: Trial;
  language: string;
  words: string;
  faults: string[];
};
