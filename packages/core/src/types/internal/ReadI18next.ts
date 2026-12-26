import type { Found } from "src/types/internal/Found";
import type { IsName } from "src/types/internal/IsName";
import type { Problem } from "src/types/internal/Problem";
import type { Trim } from "src/types/internal/Trim";

type BaseOf<Kind extends string> = Kind extends `${infer Base}(${string}`
  ? Trim<Base>
  : Kind;

/** Reads up to the next `{{`. */
type ReadWords<
  Text extends string,
  Plain extends string,
  Counted extends string,
  Moment extends string,
  Listed extends string,
> = Text extends `${infer Before}{{${infer After}`
  ? Before extends `${string}}}${string}`
    ? Problem<"A }} closes nothing">
    : HasOneBrace<Before> extends true
      ? OneBrace
      : After extends `${infer Inside}}}${infer Rest}`
        ? Inside extends `${infer Name},${infer Kind}`
          ? ReadValue<
              TrimMark<Trim<Name>>,
              BaseOf<Trim<Kind>>,
              Rest,
              Plain,
              Counted,
              Moment,
              Listed
            >
          : ReadValue<
              TrimMark<Trim<Inside>>,
              "",
              Rest,
              Plain,
              Counted,
              Moment,
              Listed
            >
        : Problem<"A {{ is never closed">
  : Text extends `${string}}}${string}`
    ? Problem<"A }} closes nothing">
    : HasOneBrace<Text> extends true
      ? OneBrace
      : Found<Plain, Counted, Moment, never, Listed>;

type OneBrace = Problem<"i18next writes a value with two braces: {{name}}">;

type HasOneBrace<Text extends string> =
  Text extends `${string}{${infer Inside}}${string}`
    ? IsName<Trim<Inside>>
    : false;

/** `{{- name}}` is the value `name`, and i18next does not escape it. */
type TrimMark<Name extends string> = Name extends `-${infer Rest}`
  ? Trim<Rest>
  : Name;

type ReadValue<
  Name extends string,
  Kind extends string,
  Rest extends string,
  Plain extends string,
  Counted extends string,
  Moment extends string,
  Listed extends string,
> =
  IsName<Name, "."> extends false
    ? Problem<`"${Name}" is no name for a value`>
    : Name extends "count"
      ? ReadWords<Rest, Plain, Counted | Name, Moment, Listed>
      : Kind extends "number" | "currency" | "relativetime"
        ? ReadWords<Rest, Plain, Counted | Name, Moment, Listed>
        : Kind extends "datetime"
          ? ReadWords<Rest, Plain, Counted, Moment | Name, Listed>
          : Kind extends "list"
            ? ReadWords<Rest, Plain, Counted, Moment, Listed | Name>
            : ReadWords<Rest, Plain | Name, Counted, Moment, Listed>;

/** What a text needs that is written as i18next writes them: `Hello {{name}}`. `count` is a number there, as it chooses the form. */
export type ReadI18next<Text extends string> =
  Text extends `${string}$t(${string}`
    ? Problem<"$t( belongs into the files of your languages. Write the words out here">
    : ReadWords<Text, never, never, never, never>;
