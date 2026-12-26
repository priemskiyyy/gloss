import { createElement, Fragment, type ReactNode } from "react";
import type { Kind } from "src/types/Kind";
import type { SourceOf } from "src/types/SourceOf";
import type { WordsOf } from "src/types/WordsOf";

const join = (parts: ReactNode[]) => createElement(Fragment, null, ...parts);

/** Gives the words that are shown now, with a `t` whose tags give elements. */
export const createRenderer = <TKind extends Kind>() => {
  // One `t` for each language. Whatever remembers a text by its `t`, as the React Compiler does, asks again after a switch and only then.
  const known = new WeakMap<object, WordsOf<TKind>>();

  return (source: SourceOf<TKind>) => {
    const words = source.words();
    const rendered = known.get(words);

    if (rendered !== undefined) {
      return rendered;
    }

    const made = { t: source.render<ReactNode>(join), format: words.format };

    known.set(words, made);

    return made;
  };
};
