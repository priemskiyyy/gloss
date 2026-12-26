/** What somebody saw and never should have. */
export type Spill = {
  language: string;
  id: string;
  /** The translation, as it was at that moment. */
  words: string;
  values: { [name: string]: unknown };
  shown: string;
  said: string;
};
