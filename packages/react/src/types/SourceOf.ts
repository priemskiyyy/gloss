import type { Source } from "@priemskiyyy/gloss";
import type { Kind } from "src/types/Kind";

/** What a provider hands down. */
export type SourceOf<TKind extends Kind> = Source<
  TKind["syntax"],
  TKind["keys"],
  TKind["id"]
>;
