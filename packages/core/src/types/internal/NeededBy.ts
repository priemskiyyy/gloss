import type { NamesIn } from "src/types/internal/NamesIn";
import type { Read } from "src/types/internal/Read";
import type { TagsOf } from "src/types/internal/TagsOf";
import type { Syntax } from "src/types/Syntax";

/** The names of everything that a text needs, written as they stand in it. */
export type NeededBy<TSyntax extends Syntax, Text extends string> =
  `{${NamesIn<Read<TSyntax, Text>>}}` | `<${TagsOf<Text>}>`;
