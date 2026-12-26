import type { IsLiteral } from "src/types/internal/IsLiteral";
import type { NamesIn } from "src/types/internal/NamesIn";
import type { Read } from "src/types/internal/Read";
import type { ReadTags } from "src/types/internal/ReadTags";
import type { TagsOf } from "src/types/internal/TagsOf";
import type { Syntax } from "src/types/Syntax";

type ProblemIn<Result> = Result extends {
  problem: infer Sentence extends string;
}
  ? Sentence
  : never;

type Clash<TSyntax extends Syntax, Text extends string> = NamesIn<
  Read<TSyntax, Text>
> &
  TagsOf<Text>;

/** Nobody said which syntax it is, so a brace may mean anything. In React that is an app without `Register`. */
type IsUnclear<
  TSyntax extends Syntax,
  Text extends string,
> = Text extends `${string}{${string}`
  ? [Syntax] extends [TSyntax]
    ? true
    : false
  : false;

/** What is wrong with a text, whatever the values are. `never` when it is fine. */
export type WrongText<TSyntax extends Syntax, Text extends string> =
  IsLiteral<Text> extends false
    ? "Write the text itself here. Nobody can translate one that is put together while the app runs"
    : [Text] extends [""]
      ? "An empty text says nothing"
      : true extends IsUnclear<TSyntax, Text>
        ? "Nobody knows how your texts are written. Write next to your Gloss: declare module '@priemskiyyy/gloss-react' { interface Register { gloss: typeof gloss } }"
        : | ProblemIn<Read<TSyntax, Text>>
          | ProblemIn<ReadTags<Text>>
          | ([Clash<TSyntax, Text>] extends [never]
              ? never
              : `"${Clash<TSyntax, Text>}" is a value and a tag. Give one of them another name`);
