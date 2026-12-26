import type { Kind } from "src/types/internal/Kind";
import type { Literal } from "src/types/internal/Literal";
import type { WithoutValues } from "src/types/internal/WithoutValues";
import type { WithValues } from "src/types/internal/WithValues";
import type { Needs } from "src/types/Needs";
import type { Said } from "src/types/Said";
import type { Syntax } from "src/types/Syntax";

// One signature for each number of arguments, so that a forgotten value names itself instead of counting arguments.

/** `t` without keys. `Translate` gives it. It has a name of its own, because TypeScript writes that into the declarations of an app that exports its `t`. */
export type TranslateText<TSyntax extends Syntax, Node> = Kind<
  TSyntax,
  Node
> & {
  <const Text extends string>(
    text: Text & WithoutValues<TSyntax, Text>,
  ): string;
  <const Text extends string>(
    text: Text & WithValues<TSyntax, Text>,
    values: Needs<TSyntax, Text, Node>,
  ): Said<Text, Node>;
  /** The same word with another meaning: `t.as("verb", "Open")`. */
  as: {
    <const Meaning extends string, const Text extends string>(
      meaning: Meaning & Literal<Meaning>,
      text: Text & WithoutValues<TSyntax, Text>,
    ): string;
    <const Meaning extends string, const Text extends string>(
      meaning: Meaning & Literal<Meaning>,
      text: Text & WithValues<TSyntax, Text>,
      values: Needs<TSyntax, Text, Node>,
    ): Said<Text, Node>;
  };
};
