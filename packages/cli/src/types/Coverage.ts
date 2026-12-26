/** How far a language is. */
export type Coverage = {
  texts: number;
  translated: number;
  /** Translated, and nobody looked at it yet. */
  waiting: number;
};
