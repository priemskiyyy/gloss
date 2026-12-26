import type { Source } from "src/types/Source";
import type { Syntax } from "src/types/Syntax";
import type { Words } from "src/types/Words";

/** One language that nobody can switch: a page of a server, or an email. */
export type Page<
  TSyntax extends Syntax,
  TKeys extends boolean,
  Id extends string,
> = Words<TSyntax, TKeys> & Source<TSyntax, TKeys, Id>;
