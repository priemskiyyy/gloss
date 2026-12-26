import type { Format } from "src/types/Format";
import type { Syntax } from "src/types/Syntax";
import type { Translate } from "src/types/Translate";

/** The words of one language. */
export type Words<
  TSyntax extends Syntax,
  TKeys extends boolean,
  Node = string,
> = {
  t: Translate<TSyntax, TKeys, Node>;
  format: Format;
};
