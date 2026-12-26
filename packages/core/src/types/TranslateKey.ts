import type { Kind } from "src/types/internal/Kind";
import type { Literal } from "src/types/internal/Literal";
import type { WithoutValues } from "src/types/internal/WithoutValues";
import type { WithValues } from "src/types/internal/WithValues";
import type { Needs } from "src/types/Needs";
import type { Said } from "src/types/Said";
import type { Syntax } from "src/types/Syntax";

/** `t` with keys. `Translate` gives it. It has a name of its own, because TypeScript writes that into the declarations of an app that exports its `t`. */
export type TranslateKey<TSyntax extends Syntax, Node> = Kind<TSyntax, Node> & {
  <const Key extends string, const Text extends string>(
    key: Key & Literal<Key>,
    text: Text & WithoutValues<TSyntax, Text>,
  ): string;
  <const Key extends string, const Text extends string>(
    key: Key & Literal<Key>,
    text: Text & WithValues<TSyntax, Text>,
    values: Needs<TSyntax, Text, Node>,
  ): Said<Text, Node>;
};
