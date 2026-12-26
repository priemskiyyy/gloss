import type { Hint } from "@priemskiyyy/gloss";
import type { ReactNode } from "react";
import type { Register } from "src/types/Register";
import type { RegisteredIn } from "src/types/RegisteredIn";
import type { RegisteredSource } from "src/types/RegisteredSource";

export type GlossProviderProps = {
  /** The Gloss of the app, or one page: `await gloss.in("uk")`. */
  gloss: RegisteredSource &
    ([RegisteredIn<Register>] extends [null]
      ? Hint<"The hooks do not know your Gloss. Write next to it: declare module '@priemskiyyy/gloss-react' { interface Register { gloss: typeof gloss } }">
      : unknown);
  children: ReactNode;
};
