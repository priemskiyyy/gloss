import { Gloss, type GlossError } from "@priemskiyyy/gloss";
import fc from "fast-check";
import { lingui } from "src/utils/lingui";
import { expect, test } from "vitest";

// `pnpm test:deep` tries many more.
const RUNS = Number.parseInt(process.env["GLOSS_RUNS"] ?? "2000", 10);

// What a translator, a program or a model leaves behind.
const piece = fc.constantFrom(
  ..."{name}|{nam}|{ name }|{{name}}|{toString}|{|}|'|''|'{'|'{name}'|#|'#'|<b>|</b>|<i>|</i>|<br/>|<a href=\"/x\">|</a>|< b>|<|>".split(
    "|",
  ),
  "{count, plural, one {# день} few {# дні} many {# днів} other {# дня}}",
  "{count, plural, one {# день}}",
  "{count, plural, other {}}",
  "{count, plural, offset:1 other {{who, select, other {#}}}}",
  "{count, plural, other {{who, select, a {# a} other {# b}}}}",
  "{count, plural, one {",
  "{count, number, percent}",
  "{count, number, currency}",
  "{count, spellout}",
  "{who, select, a {А} other {Б}}",
  "{who, select, c {В}}",
  "{who, plural, other {#}}",
  "{at}",
  "{at, number}",
  "<умови>",
  "</умови>",
  "{at, date, long}",
  "{at, date, ::yMMMd}",
  "{at, date, ::nonsense}",
  "{name, date}",
  "other {",
  String.raw`\u007bname\u007d`,
  String.raw`\x3cb\x3e`,
  "\u0000",
  "\uFDD0",
  "\uFDD1",
  " ",
  "\n",
  "слово",
  "Ще ",
  "$t(name)",
  "%s",
);

const translation = fc
  .array(piece, { minLength: 1, maxLength: 6 })
  .map((pieces) => pieces.join(""));

// The sign says where a value begins and ends, so that the test can tell it from the words.
const typed = fc
  .array(
    fc.constantFrom("<b>", "</b>", "{", "}", "'", "#", "<br/>", "x", "$&", "|"),
    { maxLength: 5 },
  )
  .map((parts) => `§${parts.join("")}§`);

const values = fc.record({
  name: typed,
  count: fc.constantFrom(0, 1, 2, 5, 11, 21, 1.5, -1, 1e21, Infinity),
  who: fc.constantFrom("a", "b", "constructor", ""),
  at: fc.constantFrom(new Date(0), 1_800_000_000_000),
});

const text =
  "Hello <b>{name}</b>, {count, plural, one {# day} other {# days}} since {at, date} for {who, select, a {her} other {them}}";

const find = async (words: string) => {
  const errors: GlossError[] = [];

  const gloss = new Gloss({
    source: "en",
    adapter: lingui(),
    languages: { uk: { [text]: words } },
    onError: (error) => {
      errors.push(error);
    },
  });

  return { errors, t: (await gloss.in("uk")).t };
};

const withoutValues = (words: string) => words.replaceAll(/§[^§]*§/g, "");

test("whatever a translation holds, nobody sees code or an empty place", async () => {
  await fc.assert(
    fc.asyncProperty(translation, values, async (words, given) => {
      const { t, errors } = await find(words);
      const said = t(text, { ...given, b: (inside) => inside });

      expect(said.trim()).not.toBe("");
      expect(withoutValues(said)).not.toMatch(
        /[{}\uFDD0\uFDD1]|<\/?[a-zу][\p{L}-]*\s*\/?>|<a href|undefined|null|NaN|\[object|GMT|1\D?800\D?000\D?000/u,
      );
      expect(errors.length).toBeLessThanOrEqual(1);
      expect(
        errors.map((error) => `${error.message} ${String(error.cause)}`).join(),
      ).not.toContain(given.name);
    }),
    { numRuns: RUNS },
  );
});

test("the same without tags and with fewer values", async () => {
  await fc.assert(
    fc.asyncProperty(translation, typed, async (words, name) => {
      const gloss = new Gloss({
        source: "en",
        adapter: lingui(),
        languages: { uk: { "Hello {name}": words } },
      });

      const said = (await gloss.in("uk")).t("Hello {name}", { name });

      expect(said.trim()).not.toBe("");
      expect(withoutValues(said)).not.toMatch(
        /[{}\uFDD0\uFDD1]|<\/?[a-z][\w-]*\s*\/?>|<a href|undefined|null|NaN|\[object/,
      );
    }),
    { numRuns: RUNS },
  );
});

const RIGHT =
  "Привіт <b>{name}</b>, {count, plural, one {# день} few {# дні} many {# днів} other {# дня}} з {at, date} для {who, select, a {неї} other {них}}";

test("a right translation that lost a piece shows nothing of its code", async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.nat(RIGHT.length),
      fc.oneof(fc.nat(8), fc.nat(RIGHT.length)),
      values,
      async (place, length, given) => {
        const cut = RIGHT.slice(0, place) + RIGHT.slice(place + length);
        const { t } = await find(cut);
        const said = t(text, { ...given, b: (inside) => inside });

        expect(said.trim()).not.toBe("");
        expect(withoutValues(said)).not.toMatch(/[{}<>#]|undefined|NaN/);
      },
    ),
    { numRuns: RUNS },
  );
});
