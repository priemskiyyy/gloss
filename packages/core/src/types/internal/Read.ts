import type { ReadI18next } from "src/types/internal/ReadI18next";
import type { ReadIcu } from "src/types/internal/ReadIcu";
import type { Syntax } from "src/types/Syntax";

/** The values of a text, or what is wrong with it. For several texts it is a union. */
export type Read<
  TSyntax extends Syntax,
  Text extends string,
> = TSyntax extends "icu" ? ReadIcu<Text> : ReadI18next<Text>;
