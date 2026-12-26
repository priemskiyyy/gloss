import type { Message } from "@priemskiyyy/gloss";
import type { Entries } from "src/types/Entries";

/** Words of a model that were said aloud, and nothing was wrong with them. */
export type Accepted = { message: Message; words: Entries };
