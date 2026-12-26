import type { Adapter } from "src/types/Adapter";
import type { CatalogSource } from "src/types/CatalogSource";
import type { Detector } from "src/types/Detector";
import type { KeyValueStoreLike } from "src/types/KeyValueStoreLike";
import type { Names } from "src/types/Names";
import type { Pseudo } from "src/types/Pseudo";
import type { Syntax } from "src/types/Syntax";
import type { GlossError } from "src/utils/GlossError";

/**
 * What a Gloss is made of.
 *
 * @example
 * const gloss = new Gloss({
 *   source: "en",
 *   adapter: lingui(),
 *   languages: { uk: () => import("./languages/uk.json") },
 *   storage: localStorage,
 *   detect: browser(),
 *   onError: (error) => flare.report(error),
 * });
 */
export type GlossOptions<
  TSyntax extends Syntax,
  TNative,
  TSource extends string,
  TLanguages extends { [language: string]: CatalogSource },
  TKeys extends boolean,
> = {
  /** The language of the texts in your code. It needs no file. */
  source: TSource;
  adapter: Adapter<TSyntax, TNative>;
  /** The other languages, each with its catalog or with a function that brings it. */
  languages: TLanguages;
  /** Keeps what somebody chose. It wins over `detect`. */
  storage?: KeyValueStoreLike;
  /** Asked one after the other, when nobody chose yet. */
  detect?: Detector | Detector[];
  /** `languages/languages.json`, which `gloss extract` writes. Phones need it to name a language. */
  names?: Names;
  /** `t("Cart.title", "Your cart")` instead of `t("Your cart")`. */
  keys?: TKeys;
  /** A language for testing, made from the words that are shown. */
  pseudo?: Pseudo;
  /** Hears what went wrong without anybody seeing it. Once for each text, and never with a value in it. */
  onError?: (error: GlossError) => unknown;
  /** The clock for `format.relative`. */
  now?: () => number;
};
