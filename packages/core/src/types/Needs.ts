import type { NamesIn } from "src/types/internal/NamesIn";
import type { Read } from "src/types/internal/Read";
import type { TagsOf } from "src/types/internal/TagsOf";
import type { ValueIn } from "src/types/internal/ValueIn";
import type { Syntax } from "src/types/Syntax";

/**
 * Everything that a text needs, read from the text itself: its values, and how each of its tags looks.
 *
 * @example
 * type Hello = Needs<"icu", "Hello {name}, you have {count, number}", string>;
 * // { name: string | number; count: number }
 */
export type Needs<
  TSyntax extends Syntax,
  Text extends string,
  Node = string,
> = [Read<TSyntax, Text>, TagsOf<Text>] extends [infer Result, infer Tags]
  ? {
      [Name in NamesIn<Result> | (Tags & string)]: Name extends Tags
        ? (words: Node) => Node
        : ValueIn<Result, Name>;
    }
  : never;
