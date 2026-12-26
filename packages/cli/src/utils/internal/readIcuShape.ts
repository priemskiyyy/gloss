import { parse, type SelectCase, type Token } from "@messageformat/parser";
import type { ValueKind } from "src/types/ValueKind";
import { createShape } from "src/utils/internal/createShape";
import { match } from "ts-pattern";

const readKind = (format: string): ValueKind => {
  if (format === "number") {
    return "number";
  }

  if (format === "date" || format === "time") {
    return "moment";
  }

  return "text";
};

/** What a text of ICU needs. It throws when the text is broken. Lingui reads its texts with the same parser. */
export const readIcuShape = (text: string) => {
  const { shape, addValue, addTags, addArm } = createShape();

  const readCases = (cases: SelectCase[], take: (key: string) => void) =>
    cases
      .map(({ key, tokens }): string => {
        take(key);

        return read(tokens);
      })
      .join(" ");

  /** Gives the words alone, so that a tag in apostrophes or around a value is found as it is shown. */
  const read = (tokens: Token[]): string =>
    tokens
      .map((token) =>
        match(token)
          .with({ type: "content" }, ({ value }) => value)
          .with({ type: "octothorpe" }, () => "#")
          .with({ type: "argument" }, ({ arg }) => {
            addValue(arg, "text");

            return " ";
          })
          .with({ type: "function" }, ({ arg, key }) => {
            addValue(arg, readKind(key));

            return " ";
          })
          .with({ type: "select" }, ({ arg, cases }) => {
            addValue(arg, "choice");

            return readCases(cases, (key) => {
              addArm("arms", arg, key);
            });
          })
          .with({ type: "plural" }, ({ arg, cases }) => {
            addValue(arg, "number");

            return readCases(cases, (key) => {
              addArm("forms", arg, key);
            });
          })
          // The forms of "1st" and "2nd" have rules of their own.
          .with({ type: "selectordinal" }, ({ arg, cases }) => {
            addValue(arg, "number");

            return readCases(cases, () => {});
          })
          .exhaustive(),
      )
      .join("");

  addTags(read(parse(text)));

  return shape;
};
