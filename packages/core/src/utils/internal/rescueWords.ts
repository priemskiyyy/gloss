import type { Place } from "src/types/internal/Place";
import type { Syntax } from "src/types/Syntax";
import type { Values } from "src/types/Values";
import { createFormat } from "src/utils/internal/createFormat";
import { markValue } from "src/utils/internal/markValue";
import { names } from "src/utils/internal/names";
import { stripMarks } from "src/utils/internal/stripMarks";

const INSIDE = String.raw`\s*(${names.value})\s*(?:,([^{}]*))?`;

const VALUE: { [Key in Syntax]: RegExp } = {
  icu: new RegExp(`\\{${INSIDE}\\}`, "g"),
  i18next: new RegExp(`\\{\\{-?${INSIDE}\\}\\}`, "g"),
};

// `$t(Other)` of i18next. Without keys the id is the text.
const NESTED = /\$t\(([^,)]*)(?:,[^)]*)?\)/g;

// Of a choice, `other` or the last form that is there.
const CHOICE = new RegExp(
  String.raw`\{\s*(${names.value})\s*,\s*(?:plural|selectordinal|select)\s*,(?:[^{}]*\{([^{}]*)\})+\s*\}`,
);

const OTHER = /\bother\s*\{([^{}]*)\}/;

/**
 * The last resort, when not even the text of the code can be formatted: no plural rules and no styles, but words that somebody can read, and never code. The values are marked.
 */
export const rescueWords = (
  text: string,
  values: Values,
  { syntax, place }: { syntax: Syntax; place: Place },
) => {
  const { date } = createFormat(place, { now: Date.now, tell: () => {} });

  const say = (value: unknown, kind: string) => {
    const isMoment =
      typeof value === "number" && /^\s*(?:date|time)/.test(kind);

    if (value instanceof Date || isMoment) {
      return date(value);
    }

    return String(value);
  };

  // A value may have braces of its own, so it waits outside until the end.
  const waiting: string[] = [];

  const put = (name: string, kind = "") => {
    if (!Object.hasOwn(values, name)) {
      return "";
    }

    waiting.push(say(values[name], kind));

    return markValue(`${waiting.length - 1}`);
  };

  let words = stripMarks(text).replaceAll(
    VALUE[syntax],
    (whole, name: string, kind: string | undefined) => {
      if (!Object.hasOwn(values, name)) {
        return whole;
      }

      return put(name, kind);
    },
  );

  const sayChoice = (before: string) =>
    before.replace(CHOICE, (whole, name: string, last: string) => {
      const [, form = last] = OTHER.exec(whole) ?? [];

      return form.replaceAll("#", () => put(name));
    });

  let next = sayChoice(words);

  // From the inside out, so that a choice in a choice is words already.
  while (next !== words) {
    words = next;
    next = sayChoice(words);
  }

  const clean = words
    .replaceAll(NESTED, "$1")
    .replaceAll(VALUE[syntax], "")
    .replaceAll(/[{}]/g, "");

  return waiting.reduce(
    (all, value, index) =>
      all.replace(markValue(`${index}`), () => markValue(value)),
    clean,
  );
};
