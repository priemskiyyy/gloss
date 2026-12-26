/** What the tests ask the page about. */
export const seen: {
  renders: { [part: string]: number };
  /** What React said about a page that does not match the server. */
  mismatches: string[];
  /** The texts after each change of the page, without the same ones twice in a row. A page that never changed has none. */
  pages: string[];
} = { renders: {}, mismatches: [], pages: [] };
