import type { Message } from "@priemskiyyy/gloss";
import type { Asked } from "src/types/Asked";

/** Something that a language has no words for yet, and the text that it belongs to. */
export type Gap = { message: Message; asked: Asked };
