import type { Format } from "src/types/Format";

type Loose = { [Name in keyof Format]: (value: unknown) => string };

/** Goes around the types, as an answer of a server does. */
export function loosenFormat(format: Format): Loose;

export function loosenFormat(format: Format): unknown {
  return format;
}
