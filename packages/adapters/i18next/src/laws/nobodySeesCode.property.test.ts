import { Gloss, type GlossError } from "@priemskiyyy/gloss";
import fc from "fast-check";
import { i18next } from "src/utils/i18next";
import { expect, test } from "vitest";

// `pnpm test:deep` tries many more.
const RUNS = Number.parseInt(process.env["GLOSS_RUNS"] ?? "2000", 10);

// What a translator, a program or a model leaves behind.
const piece = fc.constantFrom(
  ...'{{name}}|{{- name}}|{{ name }}|{{nam}}|{name}|{{|}}|{|}|{{toString}}|<b>|</b>|<i>|</i>|<br/>|<a href="/x">|</a>|<|>'.split(
    "|",
  ),
  "{{count}}",
  "{{count, number}}",
  "{{count, currency}}",
  "{{count, currency(EUR)}}",
  "{{count, nonsense}}",
  "{{at}}",
  "{{at, number}}",
  "{{at, datetime}}",
  "{{name, datetime}}",
  "{{at, datetime(dateStyle: nonsense)}}",
  "$t(name)",
  "$t(Other)",
  "$t(Nested)",
  "$t(Loop)",
  "$t(Counted)",
  '$t(Counted, {"count": 2})',
  '$t(Other, {"count": {{count}} })',
  "$t(",
  "\u0000",
  "\uFDD0",
  "\uFDD1",
  " ",
  "\n",
  "слово",
  "Ще ",
);

const translation = fc
  .array(piece, { minLength: 1, maxLength: 6 })
  .map((pieces) => pieces.join(""));

// The sign says where a value begins and ends, so that the test can tell it from the words.
const typed = fc
  .array(
    fc.constantFrom(
      "<b>",
      "</b>",
      "{{",
      "}}",
      "$t(Other)",
      "x",
      "$&",
      "{",
      '"',
    ),
    { maxLength: 5 },
  )
  .map((parts) => `§${parts.join("")}§`);

const values = fc.record({
  name: typed,
  count: fc.constantFrom(0, 1, 2, 5, 11, 21, 1.5, -1, 1e21, Infinity),
  at: fc.constantFrom(new Date(0), 1_800_000_000_000),
});

const text = "Hello <b>{{name}}</b>, {{count}} days since {{at, datetime}}";
const forms = ["", "_one", "_few", "_many", "_other"];

test("whatever a translation holds, nobody sees code or an empty place", async () => {
  await fc.assert(
    fc.asyncProperty(
      translation,
      fc.subarray(forms, { minLength: 1 }),
      values,
      async (words, some, given) => {
        const errors: GlossError[] = [];

        const uk = {
          ...Object.fromEntries(some.map((form) => [text + form, words])),
          Other: "інший",
          Nested: "ще $t(Nothing)",
          Loop: "ще $t(Loop)",
          Counted_few: "{{count}} рази",
        };

        const gloss = new Gloss({
          source: "en",
          adapter: i18next(),
          languages: { uk },
          onError: (error) => {
            errors.push(error);
          },
        });

        const { t } = await gloss.in("uk");
        const said = t(text, { ...given, b: (inside) => inside });
        const own = said.replaceAll(/§[^§]*§/g, "");

        expect(said.trim()).not.toBe("");
        expect(own).not.toMatch(
          /[{}\uFDD0\uFDD1]|<\/?[a-z][\w-]*\s*\/?>|<a href|\$t\(|undefined|null|NaN|\[object|Counted|Nothing|Loop|GMT|1\D?800\D?000\D?000/,
        );
        expect(errors.length).toBeLessThanOrEqual(1);
        expect(
          errors
            .map((error) => `${error.message} ${String(error.cause)}`)
            .join(),
        ).not.toContain(given.name);
      },
    ),
    { numRuns: RUNS },
  );
});

const RIGHT = "Привіт <b>{{name}}</b>, {{count}} днів з {{at, datetime}}";

test("a right translation that lost a piece shows nothing of its code", async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.nat(RIGHT.length),
      fc.oneof(fc.nat(8), fc.nat(RIGHT.length)),
      values,
      async (place, length, given) => {
        const cut = RIGHT.slice(0, place) + RIGHT.slice(place + length);

        const gloss = new Gloss({
          source: "en",
          adapter: i18next(),
          languages: { uk: { [text]: cut } },
        });

        const { t } = await gloss.in("uk");
        const said = t(text, { ...given, b: (inside) => inside });
        const own = said.replaceAll(/§[^§]*§/g, "");

        expect(said.trim()).not.toBe("");
        expect(own).not.toMatch(/[{}<>]|undefined|NaN/);
      },
    ),
    { numRuns: RUNS },
  );
});
