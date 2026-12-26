import type { Catalog } from "src/types/Catalog";

/** The same few texts, written as your adapter reads them. */
export type AdapterWriting = {
  /** `hello("Hello")` is `Hello {name}` in ICU. */
  hello: (greeting: string) => string;
  /** Counts days by `count`. In English it is "1 day" and "2 days". */
  days: {
    text: string;
    /** The four forms of Ukrainian, under the id `days`: день, дні, днів, дня. */
    uk: Catalog;
    /** The same without the form for 5. */
    withoutMany: Catalog;
  };
  /** A date and its time, by `at`. */
  moment: string;
  /** A text that your library cannot read, like `Hello {name`. */
  broken: string[];
};
