import type { Words } from "@priemskiyyy/gloss";
import type { ReactNode } from "react";
import type { Registered } from "src/types/Registered";

/** What `useGloss` gives. TypeScript writes this name into the declarations of a hook that hands it on. */
export type RegisteredWords = Words<
  Registered["syntax"],
  Registered["keys"],
  ReactNode
>;
