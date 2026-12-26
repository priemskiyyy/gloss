import type { IsName } from "src/types/internal/IsName";
import type { Problem } from "src/types/internal/Problem";
import type { Trim } from "src/types/internal/Trim";

type Read<
  Text extends string,
  Open extends string[],
  Names extends string,
> = Text extends `${string}<${infer After}`
  ? After extends `${infer Inside}>${infer Rest}`
    ? Inside extends `/${infer Name}`
      ? IsName<Name, "-"> extends true
        ? Open extends [Name, ...infer Below extends string[]]
          ? Read<Rest, Below, Names>
          : Problem<`</${Name}> closes nothing that is open there. To show it, pass it as a value`>
        : Read<After, Open, Names>
      : Inside extends `${infer Name}/`
        ? IsName<Trim<Name>, "-"> extends true
          ? Read<Rest, Open, Names | Trim<Name>>
          : Read<After, Open, Names>
        : IsName<Inside, "-"> extends true
          ? Read<Rest, [Inside, ...Open], Names | Inside>
          : Read<After, Open, Names>
    : ReadEnd<Open, Names>
  : ReadEnd<Open, Names>;

type ReadEnd<Open extends string[], Names extends string> = Open extends [
  infer Name extends string,
  ...string[],
]
  ? Problem<`<${Name}> is never closed. To show it, pass it as a value`>
  : { tags: Names };

/** The tags of a text: `Read the <link>terms</link>` has a `link`. `1 < 2` has none. */
export type ReadTags<Text extends string> = Read<Text, [], never>;
