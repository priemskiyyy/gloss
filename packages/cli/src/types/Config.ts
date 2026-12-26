import type { Adapter } from "@priemskiyyy/gloss";
import type { Model } from "src/types/Model";

/** What stands in `gloss.config.ts`. Folders are seen from there. */
export type Config = {
  /** The folder with your code. */
  code: string;
  /** The folder with a file for each language. */
  catalogs: string;
  /** The language of the texts in the code. */
  source: string;
  /** The same adapter as in the app. */
  adapter: () => Adapter;
  /** Whether your texts have keys, as in `t("Cart.title", "Cart")`. */
  keys?: boolean;
  /** Translates what is missing, for `gloss translate`. */
  model?: Model;
  /** How many texts the model gets at once. 100, unless you say so. */
  batch?: number;
};
