/** What the code said about a text the last time. So `check` sees what changed. */
export type LockedText = {
  text: string;
  note?: string;
  at: string[];
  /** The words that nobody looked at yet, for each language. The wait ends when they change. */
  review?: { [language: string]: string };
};
