type Anything = { [Key in never]: 1 };

type IsOneLiteral<Text extends string> = Text extends string
  ? Anything extends { [Key in Text]: 1 }
    ? false
    : true
  : never;

/** Whether the compiler knows the whole text. It does not know `Hello ${name}`, and neither does whoever translates it. */
export type IsLiteral<Text extends string> =
  false extends IsOneLiteral<Text> ? false : true;
