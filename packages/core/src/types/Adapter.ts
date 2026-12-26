import type { AdapterSession } from "src/types/AdapterSession";
import type { Syntax } from "src/types/Syntax";

/**
 * Whatever turns a text and its values into words. `testGlossAdapter` from `/testing` says whether yours keeps what Gloss relies on.
 *
 * @example
 * const adapter: Adapter<"icu", null> = {
 *   name: "mine",
 *   syntax: "icu",
 *   open: () => ({ native: null, load, format }),
 * };
 */
export type Adapter<TSyntax extends Syntax = Syntax, TNative = unknown> = {
  name: string;
  syntax: TSyntax;
  /** Called once for each Gloss, so two of them never share anything. */
  open: (options: { source: string }) => AdapterSession<TNative>;
};
