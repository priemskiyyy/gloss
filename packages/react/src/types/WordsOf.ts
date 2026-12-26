import type { Words } from "@priemskiyyy/gloss";
import type { ReactNode } from "react";
import type { Kind } from "src/types/Kind";

/** The words of a Gloss in React, where a tag gives an element. */
export type WordsOf<TKind extends Kind> = Words<
  TKind["syntax"],
  TKind["keys"],
  ReactNode
>;
