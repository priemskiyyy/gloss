import type { Join } from "src/types/Join";
import type { Language } from "src/types/Language";
import type { Syntax } from "src/types/Syntax";
import type { Translate } from "src/types/Translate";
import type { Words } from "src/types/Words";

/** What a provider takes: the Gloss of an app, or one page in one language. */
export type Source<
  TSyntax extends Syntax,
  TKeys extends boolean,
  Id extends string,
> = {
  /** The same object until the language is another one. */
  words: () => Words<TSyntax, TKeys>;
  /** Another object whenever anything about the language changed. */
  language: Language<Id>;
  subscribe: (listener: () => void) => () => void;
  /** The same words, but what the tags give is put together by `join`. */
  render: <Node>(join: Join<Node>) => Translate<TSyntax, TKeys, Node | string>;
};
