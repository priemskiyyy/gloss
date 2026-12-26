import { Gloss } from "@priemskiyyy/gloss";
import { createInstance } from "i18next";
import { i18next } from "src/utils/i18next";
import { describe, expect, test } from "vitest";

const open = (sdk?: ReturnType<typeof createInstance>) => {
  const { load, format, native } = i18next(
    sdk === undefined ? {} : { sdk },
  ).open({ source: "en" });

  return {
    load,
    native,
    say: (
      id: string,
      values: { [name: string]: unknown } = {},
      timeZone?: string,
    ) => format({ id, text: id }, values, "uk", { timeZone }),
  };
};

describe("i18next", () => {
  test("one text may ask for another one", () => {
    const { load, say } = open();

    load("uk", {
      Terms: "Умови",
      "Read $t(Terms), {{name}}": "Читай $t(Terms), {{name}}",
      Lost: "Читай $t(Nothing)",
      Open: "Читай $t(Terms",
      Counted: 'Ще $t(day, {"count": 2})',
      day_one: "{{count}} день",
      day_few: "{{count}} дні",
      day_other: "{{count}} дня",
      Uncounted: "Ще $t(day)",
    });

    expect(say("Read $t(Terms), {{name}}", { name: "Ada" })).toBe(
      "Читай Умови, Ada",
    );
    expect(say("Counted")).toBe("Ще 2 дні");
    expect(() => say("Lost")).toThrow("not there");
    expect(() => say("Uncounted")).toThrow("not there");
    expect(() => say("Open")).toThrow("never closed");
  });

  test("what stands in another text is looked at too", () => {
    const { load, say } = open();

    load("uk", {
      Shop: "Крамниця $t(Brand)",
      Visit: "Завітай: $t(Shop)",
      Loop: "Знову $t(Loop)",
      One: "Так $t(Two)",
      Two: "І $t(One)",
      Twice: "$t(Terms) і $t(Terms)",
      Terms: "Умови",
      "Go $t(day)": "Іди $t(day)",
      day_few: "{{count}} дні $t(Brand)",
      day_other: "{{count}} дня",
      "Go $t(hour)": "Іди $t(hour)",
      hour_few: "{{count}} години",
      hour_other: "{{count}} години",
    });

    expect(() => say("Visit")).toThrow("not there");
    expect(() => say("Go $t(day)", { count: 2 })).toThrow("not there");
    expect(say("Go $t(hour)", { count: 2 })).toBe("Іди 2 години");
    expect(() => say("Loop")).toThrow("asks for itself");
    expect(() => say("One")).toThrow("asks for itself");
    expect(say("Twice")).toBe("Умови і Умови");
  });

  test("a date or a list is never shown as code writes it", () => {
    const { load, format } = i18next().open({ source: "en" });
    const at = new Date(Date.UTC(2027, 0, 10, 12));

    load("uk", {
      plain: "Сплачено {{at}}",
      number: "Сплачено {{at, number}}",
      nested: "Сплачено: $t(plain)",
      right: "Сплачено {{at, datetime}}",
      wrong: "Сплачено {{at, datetime(dateStyle: tiny)}}",
      names: "Хто: {{names}}",
    });

    const say = (id: string, values: { [name: string]: unknown }) =>
      format(
        { id, text: "Paid {{at, datetime}} by {{names, list}}" },
        values,
        "uk",
        { timeZone: "UTC" },
      );

    for (const value of [at, at.getTime()]) {
      for (const id of ["plain", "number", "nested", "wrong"]) {
        expect(() => say(id, { at: value })).toThrow(/date/);
      }

      expect(say("right", { at: value })).toBe("Сплачено 10.01.2027");
    }

    expect(() => say("names", { names: ["Ada", "Bob"] })).toThrow("is a list");
  });

  test("a text in a list may look like code, and stays what it is", async () => {
    const { t } = new Gloss({
      source: "en",
      adapter: i18next(),
      languages: {},
    });

    expect(
      t("Files: {{names, list}}", { names: ["<b>a</b>", "{x}", "c"] }),
    ).toBe("Files: <b>a</b>, {x}, and c");
    expect(
      t("See <b>{{names, list}}</b>", {
        names: ["a</b>", "<b>"],
        b: (words) => `*${words}*`,
      }),
    ).toBe("See *a</b> and <b>*");
  });

  test("somebody who types $t( cannot reach another text, or show it as code", () => {
    const { load, say } = open();

    load("uk", {
      Terms: "Умови",
      "Hi {{name}}": "Привіт {{name}}",
      "Hi {{name}} $t(Terms)": "Привіт {{name}} $t(Terms)",
    });

    expect(say("Hi {{name}}", { name: "$t(Terms)" })).toBe("Привіт $t(Terms)");
    expect(() =>
      say("Hi {{name, list}} $t(Terms)", { name: ["Ada", "$t(Terms)"] }),
    ).toThrow("switches the $t( of the text off");
    expect(() => say("Hi {{name}} $t(Terms)", { name: "$t(Terms)" })).toThrow(
      "switches",
    );
  });

  test("without a form for this number it throws, and never shows the id", () => {
    const { load, say } = open();

    load("uk", { days_one: "{{count}} день", days_few: "{{count}} дні" });

    expect(say("days", { count: 21 })).toBe("21 день");
    expect(() => say("days", { count: 5 })).toThrow("form");
    expect(() => say("days")).toThrow("form");
    expect(() => say("days", { count: "21" })).toThrow("form");
  });

  test("numbers, money, lists and dates follow the language and the time zone", () => {
    const { say } = open();
    const at = new Date(Date.UTC(2027, 0, 10, 12));
    const plain = (words: string) => words.replaceAll(/[\u00A0\u202F]/g, " ");

    expect(plain(say("{{sum, number}}", { sum: 1234.5 }))).toBe("1 234,5");
    expect(plain(say("{{sum, currency(UAH)}}", { sum: 5 }))).toBe("5,00 ₴");
    expect(say("{{all, list}}", { all: ["а", "б"] })).toBe("а і б");
    expect(say("{{at, datetime}}", { at }, "Pacific/Kiritimati")).toBe(
      "11.01.2027",
    );
  });

  test("a value may have a dot in its name", () => {
    expect(open().say("{{user.name}}", { "user.name": "Ada" })).toBe("Ada");
  });

  test("your own instance keeps its texts and its formatters", async () => {
    const sdk = createInstance();

    await sdk.init({
      lng: "de",
      resources: { de: { translation: { mine: "Meins" } } },
      // Then it no longer looks for a whole id after it split one.
      ignoreJSONStructure: false,
    });
    sdk.services.formatter?.add("loud", (value: unknown) => `${value}!`);

    const { load, say, native } = open(sdk);

    load("uk", {
      "Hi {{name}}": "Привіт {{name, loud}}",
      // i18next splits an id at a dot and at a colon, unless both separators are off.
      "Yes: go. Now!": "Так: йди. Зараз!",
    });

    expect(say("Yes: go. Now!")).toBe("Так: йди. Зараз!");
    expect(native).toBe(sdk);
    // It escapes for HTML, and a value is text here.
    expect(say("Hi {{name}}", { name: "<b>" })).toBe("Привіт <b>!");
    expect(sdk.t("mine")).toBe("Meins");
    expect(sdk.language).toBe("de");
  });

  test("your own instance never answers with words from elsewhere", async () => {
    const sdk = createInstance();

    await sdk.init({
      lng: "de",
      fallbackLng: "fr",
      fallbackNS: "mine",
      resources: { uk: { mine: { Open: "Моє" } } },
    });

    const { load, say } = open(sdk);

    load("fr", { days_one: "{{count}} jour", days_other: "{{count}} jours" });
    load("uk", { days_one: "{{count}} день", days_few: "{{count}} дні" });

    expect(say("Open")).toBe("Open");
    // French has the form "one" for it.
    expect(() => say("days", { count: 0 })).toThrow("form");
  });

  test("your own instance may still be on its way", async () => {
    const sdk = createInstance();
    const ready = sdk.init({ lng: "de" });
    const { options } = sdk;
    const { load, say } = open(sdk);

    expect(sdk.options).toBe(options);

    load("uk", { "Hi {{name}}": "Привіт {{name}}" });

    expect(say("Hi {{name}}", { name: "Ada" })).toBe("Привіт Ada");
    await ready;
    expect(sdk.language).toBe("de");
    expect(say("Hi {{name}}", { name: "Ada" })).toBe("Привіт Ada");
  });

  test.each(["{{", "{{name,", "$t(", "$t(name"])(
    "a long row of spaces after %s holds nobody up",
    (start) => {
      const { load, say } = open();
      const from = performance.now();

      load("uk", { "Hi {{name}}": `${start}${" ".repeat(3_000)}` });

      expect(() => say("Hi {{name}}", { name: "Ada" })).toThrow();
      expect(performance.now() - from).toBeLessThan(500);
    },
  );

  // Gloss sees the braces in it and says the source, so here only the time counts.
  test("a long row of spaces between braces the wrong way round holds nobody up", () => {
    const { load, say } = open();
    const from = performance.now();

    load("uk", { Hi: `}}{{${" ".repeat(3_000)}` });

    expect(say("Hi")).toContain("}}{{");
    expect(performance.now() - from).toBeLessThan(500);
  });
});
