import type { Sign } from "src/types/internal/Sign";

// Written out, and not computed from a parameter, because the compiler asks this for every name in every text.
type Never = `${string}${Sign}${string}`;
type WithHyphen = `${string}-${string}`;
type WithDot = `${string}.${string}`;

/** Whether it can be the name of a value or of a tag: `count`, and not `1 < 2`. A tag may have a hyphen, and a value of i18next a dot. */
export type IsName<
  Text extends string,
  Also extends "-" | "." | null = null,
> = Text extends "" | Never
  ? false
  : Text extends WithHyphen
    ? Also extends "-"
      ? true
      : false
    : Text extends WithDot
      ? Also extends "."
        ? true
        : false
      : true;
