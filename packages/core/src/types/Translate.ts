import type { Syntax } from "src/types/Syntax";
import type { TranslateKey } from "src/types/TranslateKey";
import type { TranslateText } from "src/types/TranslateText";

/**
 * The type of `t`. It takes a text and exactly what that text needs, and a text without tags gives a string.
 *
 * @example
 * const greet = (t: Translate<"icu", false>) => t("Hello {name}", { name: "Ada" });
 */
export type Translate<
  TSyntax extends Syntax,
  TKeys extends boolean,
  Node = string,
> = TKeys extends true
  ? TranslateKey<TSyntax, Node>
  : TranslateText<TSyntax, Node>;
