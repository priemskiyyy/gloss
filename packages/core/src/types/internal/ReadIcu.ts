import type { Found } from "src/types/internal/Found";
import type { IsName } from "src/types/internal/IsName";
import type { Problem } from "src/types/internal/Problem";
import type { Trim } from "src/types/internal/Trim";
import type { Unquote } from "src/types/internal/Unquote";

type Arm = [name: string, arm: string];

type PluralForm =
  "zero" | "one" | "two" | "few" | "many" | "other" | `=${bigint}`;
type Style = "short" | "medium" | "long" | "full" | "default";

// Every step hands on what is known so far: the open choices, and then the names by what they accept. One object for all of it would read better, and takes the compiler twice as long.

/** Reads words, up to the next brace. */
type ReadWords<
  Text extends string,
  Open extends string,
  Plain extends string,
  Counted extends string,
  Moment extends string,
  Arms extends Arm,
> = Text extends `${infer Before}{${infer After}`
  ? Before extends `${string}}${string}`
    ? CloseArm<Text, Open, Plain, Counted, Moment, Arms>
    : ReadValue<After, Open, Plain, Counted, Moment, Arms>
  : Text extends `${string}}${string}`
    ? CloseArm<Text, Open, Plain, Counted, Moment, Arms>
    : Open extends ""
      ? Found<Plain, Counted, Moment, Arms>
      : Problem<"A { is never closed">;

type CloseArm<
  Text extends string,
  Open extends string,
  Plain extends string,
  Counted extends string,
  Moment extends string,
  Arms extends Arm,
> = Text extends `${string}}${infer Rest}`
  ? Open extends ""
    ? Problem<"A } closes nothing. Write '}' to show one">
    : ReadArms<Rest, Open, Plain, Counted, Moment, Arms>
  : never;

/** Reads what comes after a `{`. */
type ReadValue<
  Text extends string,
  Open extends string,
  Plain extends string,
  Counted extends string,
  Moment extends string,
  Arms extends Arm,
> = Text extends `${infer Head}}${infer Rest}`
  ? Head extends `${infer Name},${infer Tail}`
    ? IsName<Trim<Name>> extends false
      ? Problem<`"${Trim<Name>}" is no name for a value`>
      : Tail extends `${infer Kind},${infer Style}`
        ? Trim<Kind> extends "plural" | "selectordinal"
          ? Text extends `${string},${string},${infer Forms}`
            ? ReadArms<
                Forms,
                `${Trim<Name>}, ${Trim<Kind>};${Open}`,
                Plain,
                Counted | Trim<Name>,
                Moment,
                Arms
              >
            : never
          : Trim<Kind> extends "select"
            ? Text extends `${string},${string},${infer Forms}`
              ? ReadArms<
                  Forms,
                  `${Trim<Name>}, select;${Open}`,
                  Plain,
                  Counted,
                  Moment,
                  Arms
                >
              : never
            : ReadStyled<
                Trim<Name>,
                Trim<Kind>,
                Trim<Style>,
                Rest,
                Open,
                Plain,
                Counted,
                Moment,
                Arms
              >
        : ReadStyled<
            Trim<Name>,
            Trim<Tail>,
            "",
            Rest,
            Open,
            Plain,
            Counted,
            Moment,
            Arms
          >
    : IsName<Trim<Head>> extends false
      ? Problem<`"${Trim<Head>}" is no name for a value. Write '{' to show a brace`>
      : ReadWords<Rest, Open, Plain | Trim<Head>, Counted, Moment, Arms>
  : Problem<"A { is never closed">;

type ReadStyled<
  Name extends string,
  Kind extends string,
  Written extends string,
  Rest extends string,
  Open extends string,
  Plain extends string,
  Counted extends string,
  Moment extends string,
  Arms extends Arm,
> = Kind extends "number"
  ? Written extends "" | "percent" | "decimal"
    ? ReadWords<Rest, Open, Plain, Counted | Name, Moment, Arms>
    : Problem<`"${Written}" is no style of a number here, only percent is. Use format.number and hand the words in as a value`>
  : Kind extends "date"
    ? Written extends "" | Style | `::${string}`
      ? ReadWords<Rest, Open, Plain, Counted, Moment | Name, Arms>
      : Problem<`"${Written}" is no style of a date. There are short, medium, long, full and ::yMMMd`>
    : Kind extends "time"
      ? Written extends "" | Style
        ? ReadWords<Rest, Open, Plain, Counted, Moment | Name, Arms>
        : Problem<`"${Written}" is no style of a time. There are short, medium, long and full`>
      : Kind extends "plural" | "selectordinal" | "select"
        ? Problem<`{${Name}, ${Kind}} has no forms`>
        : Problem<`"${Kind}" is no kind of a value. There are plural, selectordinal, select, number, date and time`>;

/** Reads the forms of a choice: `one {# day} other {# days}}`. */
type ReadArms<
  Text extends string,
  Open extends string,
  Plain extends string,
  Counted extends string,
  Moment extends string,
  Arms extends Arm,
> = Open extends `${infer Name}, ${infer Kind};${infer Below}`
  ? Trim<Text> extends `}${infer Rest}`
    ? Kind extends `${string}!`
      ? ReadWords<Rest, Below, Plain, Counted, Moment, Arms>
      : Problem<`{${Name}, ${Kind}} has no form other`>
    : Text extends `${infer Label}{${infer Words}`
      ? Kind extends `select${string}`
        ? IsName<Trim<Label>> extends true
          ? ReadWords<
              Words,
              `${Name}, ${Mark<Kind, Trim<Label>>};${Below}`,
              Plain,
              Counted,
              Moment,
              Arms | [Name, Trim<Label>]
            >
          : Problem<`"${Trim<Label>}" is no form of {${Name}, select}`>
        : TrimOffset<Trim<Label>> extends PluralForm
          ? ReadWords<
              Words,
              `${Name}, ${Mark<Kind, TrimOffset<Trim<Label>>>};${Below}`,
              Plain,
              Counted,
              Moment,
              Arms
            >
          : Problem<`"${Trim<Label>}" is no form of {${Name}, ${Kind}}. There are zero, one, two, few, many, other and =1`>
      : Problem<"A { is never closed">
  : never;

/** `plural!` is a plural that has its `other`. */
type Mark<Kind extends string, Label extends string> = Label extends "other"
  ? Kind extends `${string}!`
    ? Kind
    : `${Kind}!`
  : Kind;

/** `offset:1 one` is the form `one`. */
type TrimOffset<Label extends string> = Label extends `offset:${infer Rest}`
  ? Trim<Rest> extends `${bigint} ${infer Form}`
    ? Trim<Form>
    : Label
  : Label;

/** What a text needs that is written as ICU writes them: `Hello {name}` and `{count, plural, one {# day} other {# days}}`. */
export type ReadIcu<Text extends string> =
  Unquote<Text> extends infer Plain
    ? Plain extends string
      ? ReadWords<Plain, "", never, never, never, never>
      : Plain
    : never;
