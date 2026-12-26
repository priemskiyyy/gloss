import type { Message } from "@priemskiyyy/gloss";
import type { Shape } from "src/types/Shape";

/** A text that is said again and again. */
export type Rehearsal = {
  message: Message;
  needs: Shape;
  /** Whether the text shows a brace on purpose, as `Write '{name}'` does. */
  showsCode: boolean;
};
