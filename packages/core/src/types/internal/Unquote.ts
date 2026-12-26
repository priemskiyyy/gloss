import type { Problem } from "src/types/internal/Problem";

type Brace = "{" | "}";

type SkipQuoted<Text extends string> = Text extends `${string}'${infer Rest}`
  ? Rest extends `'${infer More}`
    ? SkipQuoted<More>
    : Rest
  : "";

/** Whether it matters that `'#` begins a quote in a plural, and nowhere else: a brace is read or not. */
type IsUnclear<After extends string> =
  After extends `${infer Inside}'${infer Rest}`
    ? Inside extends `${string}${Brace}${string}`
      ? true
      : Rest extends `'${string}`
        ? true
        : false
    : After extends `${string}${Brace}${string}`
      ? true
      : false;

/** Takes out what stands in apostrophes, by the rules of ICU: `'{name}'` is shown as it is, and `it's` is only a word. */
export type Unquote<
  Text extends string,
  Read extends string = "",
> = Text extends `${infer Before}'${infer After}`
  ? After extends `'${infer Rest}`
    ? Unquote<Rest, `${Read}${Before}`>
    : After extends `#${infer Rest}`
      ? IsUnclear<Rest> extends true
        ? Problem<"'# begins a quote in a plural, and nowhere else. Write '' where you want to show an apostrophe">
        : Unquote<SkipQuoted<After>, `${Read}${Before}`>
      : After extends `${Brace}${string}'${string}`
        ? Unquote<SkipQuoted<After>, `${Read}${Before}`>
        : Unquote<After, `${Read}${Before}`>
  : `${Read}${Text}`;
