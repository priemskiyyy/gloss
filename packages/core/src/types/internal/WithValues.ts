import type { Hint } from "src/types/Hint";
import type { NeededBy } from "src/types/internal/NeededBy";
import type { WrongText } from "src/types/internal/WrongText";
import type { Syntax } from "src/types/Syntax";

/** Lets a text through that has a value or a tag. */
export type WithValues<TSyntax extends Syntax, Text extends string> = [
  WrongText<TSyntax, Text>,
] extends [never]
  ? [NeededBy<TSyntax, Text>] extends [never]
    ? Hint<"This text has no value and no tag. Leave the values out">
    : unknown
  : Hint<WrongText<TSyntax, Text>>;
