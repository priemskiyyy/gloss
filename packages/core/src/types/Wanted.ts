/** What somebody would like to read: one language, several with the best first, the header `accept-language`, or nothing when nobody knows. */
export type Wanted =
  string | Iterable<string, unknown, unknown> | null | undefined;
