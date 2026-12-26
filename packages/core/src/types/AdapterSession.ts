import type { Catalog } from "src/types/Catalog";
import type { Message } from "src/types/Message";
import type { Values } from "src/types/Values";

/** What an adapter gives to one Gloss. */
export type AdapterSession<TNative = unknown> = {
  /** The library behind it, for what Gloss does not cover. */
  native: TNative;
  load: (language: string, catalog: Catalog) => void;
  /**
   * Says a text in this language, whatever is shown now. Without a translation it says the text itself, by the rules of this language.
   *
   * It throws when the text is broken or a value is not there. It never shows code, and never leaves a place empty.
   */
  format: (
    message: Message,
    values: Values,
    language: string,
    options: { timeZone: string | undefined },
  ) => string;
};
