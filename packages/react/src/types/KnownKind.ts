import type { Syntax } from "@priemskiyyy/gloss";
import type { Kind } from "src/types/Kind";

type Unknown = { syntax: Syntax; keys: false; id: string };

/** A kind for the hooks, also when nobody said which. Then the provider tells what to write, and only once. */
export type KnownKind<TKind> = TKind extends Kind ? TKind : Unknown;
