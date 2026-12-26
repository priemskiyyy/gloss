import {
  compileMessageOrThrow,
  type CompiledIcuChoices,
  type CompiledMessageToken,
} from "@lingui/message-utils/compileMessage";
import type { Demand } from "src/types/Demand";
import type { Prepared } from "src/types/Prepared";
import { getMomentOptions } from "src/utils/internal/getMomentOptions";

type Counted = { name: string; hasOffset: boolean };

const isChoices = (format: unknown): format is CompiledIcuChoices =>
  typeof format === "object" && format !== null;

/**
 * Reads a text with Lingui's parser, and mends two things on the way: Lingui shows a `#` as it is when it stands in a `select` inside of a `plural`, and knows no time zone.
 */
export const readText = (
  text: string,
  timeZone: string | undefined,
): Prepared => {
  const demands: Demand[] = [];

  const readForms = (
    choices: CompiledIcuChoices,
    readOne: (token: CompiledMessageToken) => CompiledMessageToken,
  ) => {
    const { offset: _, ...forms } = choices;
    const ready = { ...choices };

    for (const [form, tokens] of Object.entries(forms)) {
      ready[form] = tokens.map(readOne);
    }

    return ready;
  };

  const read = (
    token: CompiledMessageToken,
    counted: Counted | null,
  ): CompiledMessageToken => {
    if (token === "#" && counted !== null) {
      if (counted.hasOffset) {
        throw new Error("Lingui cannot count from an offset in a select");
      }

      return [counted.name, "number"];
    }

    if (typeof token === "string") {
      return token;
    }

    const [name, kind, format] = token;

    if (kind === undefined) {
      demands.push({ name, kind: null, forms: [] });

      return token;
    }

    if (kind === "date" || kind === "time") {
      demands.push({ name, kind, forms: [] });

      if (timeZone === undefined) {
        return token;
      }

      return [name, kind, getMomentOptions(kind, format, timeZone)];
    }

    if (!isChoices(format)) {
      demands.push({ name, kind, forms: [] });

      return token;
    }

    demands.push({ name, kind, forms: Object.keys(format) });

    if (kind === "select") {
      return [name, kind, readForms(format, (one) => read(one, counted))];
    }

    const inside = { name, hasOffset: (format.offset ?? 0) !== 0 };

    // Right inside of a plural, Lingui counts by itself.
    return [
      name,
      kind,
      readForms(format, (one) => {
        if (one === "#") {
          return one;
        }

        return read(one, inside);
      }),
    ];
  };

  // A `#` in quotes is a word, and Lingui forgets the quotes. Written like this it stays one.
  const tokens = compileMessageOrThrow(text, (words) => {
    if (words === "#") {
      return String.raw`\x23`;
    }

    return words;
  });

  return { tokens: tokens.map((token) => read(token, null)), demands };
};
