/** A text that somebody should translate. */
export type Asked = {
  /** Give the words back under it. */
  id: string;
  text: string;
  /** The form of a number that is wanted: `few`. Only i18next asks for each by itself, and it is `null` everywhere else. */
  form: string | null;
  /** What `// Translators: …` says above it in the code. */
  note: string | null;
  /** The files that show it. They often say more than the text. */
  files: string[];
  /** Why the last answer was refused, when there was one. */
  refused: { words: string; reasons: string[] } | null;
};
