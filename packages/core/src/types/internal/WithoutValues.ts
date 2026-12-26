import type { Hint } from "src/types/Hint";
import type { NeededBy } from "src/types/internal/NeededBy";
import type { WrongText } from "src/types/internal/WrongText";
import type { Syntax } from "src/types/Syntax";

/** Lets a text through that stands alone, and names what the others need. */
export type WithoutValues<TSyntax extends Syntax, Text extends string> = [
  WrongText<TSyntax, Text>,
] extends [never]
  ? [NeededBy<TSyntax, Text>] extends [never]
    ? unknown
    : Hint<`This text needs ${NeededBy<TSyntax, Text>}. Pass it with the values, after the text`>
  : Hint<WrongText<TSyntax, Text>>;
