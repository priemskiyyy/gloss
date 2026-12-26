import type { Hint } from "src/types/Hint";
import type { IsLiteral } from "src/types/internal/IsLiteral";

/** Lets a key or a meaning through that `gloss extract` can read. */
export type Literal<Word extends string> =
  IsLiteral<Word> extends true
    ? unknown
    : Hint<"Write it out here, or gloss extract does not find it">;
