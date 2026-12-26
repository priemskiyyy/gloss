import type { Syntax } from "@priemskiyyy/gloss";

/** What the hooks have to know of a Gloss: how its texts are written, whether they have keys, and its languages. */
export type Kind = { syntax: Syntax; keys: boolean; id: string };
