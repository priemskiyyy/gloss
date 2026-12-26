type Space = " " | "\n" | "\t" | "\r";

/** A text without the spaces and line breaks around it. */
export type Trim<Text extends string> = Text extends `${Space}${infer Rest}`
  ? Trim<Rest>
  : Text extends `${infer Rest}${Space}`
    ? Trim<Rest>
    : Text;
