import type { Syntax } from "@priemskiyyy/gloss";
import type { Asked } from "src/types/Asked";

/** What one language still needs, for a `Model`. */
export type Task = {
  from: string;
  to: string;
  /** How the texts are written: `{name}` in `icu`, and `{{name}}` in `i18next`. */
  syntax: Syntax;
  texts: Asked[];
};
