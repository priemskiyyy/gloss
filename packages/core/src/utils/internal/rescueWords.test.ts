import { rescueWords } from "src/utils/internal/rescueWords";
import { stripMarks } from "src/utils/internal/stripMarks";
import { describe, expect, test } from "vitest";

const place = { language: "en", timeZone: "UTC" };

const rescue = (text: string, values = {}) =>
  stripMarks(rescueWords(text, values, { syntax: "icu", place }));

describe("rescueWords", () => {
  test.each([
    ["Hello {name}", { name: "Ada" }, "Hello Ada"],
    ["{at, date, long}", { at: "today" }, "today"],
    ["{n, plural, one {it} other {{name}}}", { n: 1, name: "Ada" }, "Ada"],
    ["{n, plural, one {# day} other {# days}}", { n: 1 }, "1 days"],
    ["{n, plural, other {# days} one {# day}}", { n: 1 }, "1 days"],
    ["{who, select, a {her} b {their}}", { who: "x" }, "their"],
    ["{n, plural, one {# day}}", { n: 1 }, "1 day"],
    ["{n, plural, one {# day} many {# d}}", { n: 1 }, "1 d"],
    [
      "{n, plural, other {{who, select, a {her} other {their}} # days}}",
      { n: 2, who: "a" },
      "their 2 days",
    ],
    [
      "{n, plural, other {{name} # times}}",
      { n: 2, name: "Ada" },
      "Ada 2 times",
    ],
  ])("%s", (text, values, words) => {
    expect(rescue(text, values)).toBe(words);
  });

  test.each([
    ["Hello {{name}}", { name: "Ada" }, "Hello Ada"],
    ["Hello {{- name}}", { name: "Ada" }, "Hello Ada"],
    ["{{at, datetime}}", { at: "today" }, "today"],
    ["Hello {{name}}", {}, "Hello "],
    ["Hello {name}", { name: "Ada" }, "Hello name"],
    ['See $t(The terms) and $t(Us, {"count": 1})', {}, "See The terms and Us"],
  ])("%s, as i18next writes it", (text, values, words) => {
    expect(
      stripMarks(rescueWords(text, values, { syntax: "i18next", place })),
    ).toBe(words);
  });

  test("a moment is a date, and never the milliseconds of one", () => {
    const at = Date.UTC(2027, 0, 10, 12);

    expect(rescue("{at, date} {n", { at })).toBe("Jan 10, 2027 n");
    expect(rescue("{at, time, short} {n", { at })).toBe("Jan 10, 2027 n");
    expect(rescue("{at} {n", { at: new Date(at) })).toBe("Jan 10, 2027 n");
    expect(rescue("{at, date} {n", { at: 1e20 })).toBe(" n");
    expect(
      stripMarks(
        rescueWords(
          "{{at, datetime}} {{n",
          { at },
          { syntax: "i18next", place: { ...place, language: "de" } },
        ),
      ),
    ).toBe("10.01.2027 n");
  });

  test("a value may look like code, and stays what it is", () => {
    const name = "{x} # {n, plural, other {y}} $& $1";

    expect(rescue("Hello {name}!", { name })).toBe(`Hello ${name}!`);
    expect(rescue("{n, plural, other {# {name}}}", { n: 1, name })).toBe(
      `1 ${name}`,
    );
  });

  test("what nobody passed leaves no code", () => {
    expect(rescue("Hello {name}, {n, plural, other {# days}}")).toBe(
      "Hello ,  days",
    );
    expect(rescue("Hello {name")).toBe("Hello name");
    expect(rescue("Hello {toString}")).toBe("Hello ");
    expect(rescue("Hello {імʼя}")).toBe("Hello ");
  });

  // Two parts of a pattern that both take a space try each way to share a long row of them, and that takes seconds.
  test.each(["{n,", "{n, date", "{{n", "{{n,", "$t(", "$t(n"])(
    "a long row after %s holds nobody up",
    (start) => {
      const from = performance.now();
      const words = `${start}${" ".repeat(3_000)}`;
      const more = `${start}${"x".repeat(20_000)}`;

      rescueWords(words, { n: 1 }, { syntax: "icu", place });
      rescueWords(more, { n: 1 }, { syntax: "icu", place });
      rescueWords(words, { n: 1 }, { syntax: "i18next", place });
      rescueWords(more, { n: 1 }, { syntax: "i18next", place });

      expect(performance.now() - from).toBeLessThan(500);
    },
  );
});
