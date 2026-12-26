import type { Source } from "src/types/Source";
import type { Switched } from "src/types/Switched";
import type { Syntax } from "src/types/Syntax";

type Strict = {
  words: () => { t: object };
  language: { set: (id: never) => Promise<Switched> };
  in?: (id: never) => Promise<object>;
};

type Loose = {
  t: (text: string, values?: unknown) => string;
  set: (id: string) => Promise<Switched>;
  in: (
    id: string,
    options?: { timeZone: string },
  ) => Promise<Source<Syntax, false, string>>;
};

/** Goes around the types, as an answer of a server or a file from somewhere does. */
export function loosen(source: Strict): Loose;

export function loosen(source: Strict): unknown {
  return {
    t: source.words().t,
    set: source.language.set,
    in: source.in,
  };
}
