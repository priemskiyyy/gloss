import type { KindOf } from "src/types/KindOf";

/** The kind of the Gloss that somebody registered, or `null` when nobody did. */
export type RegisteredIn<TRegister> = TRegister extends { gloss: infer TGloss }
  ? KindOf<TGloss>
  : null;
