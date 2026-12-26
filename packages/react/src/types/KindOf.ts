import type { Source, Syntax } from "@priemskiyyy/gloss";

/** The kind of a Gloss, or `null` when it is none. */
export type KindOf<TGloss> =
  TGloss extends Source<
    infer TSyntax extends Syntax,
    infer TKeys extends boolean,
    infer Id extends string
  >
    ? { syntax: TSyntax; keys: TKeys; id: Id }
    : null;
