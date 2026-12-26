import { I18n, setupI18n } from "@lingui/core";
import { compileMessage } from "@lingui/message-utils/compileMessage";
import { Gloss, type GlossError } from "@priemskiyyy/gloss";
import { lingui } from "src/utils/lingui";
import { describe, expect, test, vi } from "vitest";

const NOON = Date.UTC(2027, 0, 10, 12, 30, 45);

const open = () => lingui().open({ source: "en" });

const say = (
  text: string,
  values: { [name: string]: unknown } = {},
  language = "en",
  timeZone?: string,
) => open().format({ id: "any", text }, values, language, { timeZone });

describe("lingui", () => {
  test("a # in a select inside of a plural counts, which Lingui forgets", () => {
    const text =
      "{count, plural, one {{who, select, a {her # day} other {# day}}} other {{who, select, a {her # days} other {# days}}}}";

    expect(say(text, { count: 1, who: "a" })).toBe("her 1 day");
    expect(say(text, { count: 1200, who: "x" })).toBe("1,200 days");
    expect(
      say(
        "{a, plural, other {# {b, plural, other {# {c, select, other {#}}}}}}",
        {
          a: 1,
          b: 2,
          c: "x",
        },
      ),
    ).toBe("1 2 2");
  });

  test("from an offset it cannot count there, so it throws", () => {
    const [direct, nested] = [
      "{count, plural, offset:1 one {# more} other {# more}}",
      "{count, plural, offset:1 other {{who, select, other {#}}}}",
    ];

    expect(say(direct, { count: 3 })).toBe("2 more");
    expect(() => say(nested, { count: 3, who: "a" })).toThrow("offset");
  });

  test("a # in quotes is a word", () => {
    expect(say("{count, plural, other {'#'}}", { count: 3 })).toBe("#");
    expect(say("{count, plural, other {'#'{count}: #}}", { count: 3 })).toBe(
      "#3: 3",
    );
    expect(say("Number #")).toBe("Number #");
  });

  test("a select needs a form that fits", () => {
    expect(say("{who, select, a {A}}", { who: "a" })).toBe("A");
    expect(() => say("{who, select, a {A}}", { who: "b" })).toThrow("select");
    expect(say("{on, select, true {on} other {off}}", { on: true })).toBe("on");
  });

  test("what is no number is never counted", () => {
    const text = "{count, plural, one {# day} other {# days}}";

    expect(say(text, { count: "5" })).toBe("5 days");

    for (const count of ["five", "", " ", Number.NaN, true, 5n]) {
      expect(() => say(text, { count })).toThrow("does not fit plural");
    }
  });

  test("a kind that nobody knows throws, instead of a line in the console", () => {
    expect(() => say("{count, spellout}", { count: 1 })).toThrow(
      "does not fit spellout",
    );
  });

  test("an apostrophe of a language is a word", () => {
    expect(say("Bienvenue à l'{name}", { name: "Ada" })).toBe(
      "Bienvenue à l'Ada",
    );
    expect(say("It''s {name}", { name: "Ada" })).toBe("It's Ada");
  });

  const styles = ["", ", short", ", medium", ", default", ", long", ", full"];

  test.each([
    ...styles.flatMap((style) => [`{at, date${style}}`, `{at, time${style}}`]),
    "{at, date, ::yMMMMd}",
    "{at, date, ::EEEdMMM}",
  ])("%s means with a time zone what Lingui means by it", (text) => {
    const { timeZone } = Intl.DateTimeFormat().resolvedOptions();

    for (const language of ["en", "uk", "de"]) {
      const real = setupI18n({
        locale: language,
        messages: { [language]: {} },
      });

      real.setMessagesCompiler(compileMessage);

      const expected = real._({ id: "x", message: text, values: { at: NOON } });

      expect(say(text, { at: NOON }, language)).toBe(expected);
      expect(say(text, { at: NOON }, language, timeZone)).toBe(expected);
    }
  });

  test("a date is never shown as it is, or as its milliseconds", () => {
    const session = open();

    session.load("uk", {
      plain: "Сплачено {at}",
      number: "Сплачено {at, number}",
      counted: "Сплачено {at, plural, other {#}}",
      both: "Сплачено {at, date} о {at}",
      time: "Сплачено о {at, time, short}",
    });

    const sayPaid = (id: string, at: Date | number) =>
      session.format({ id, text: "Paid {at, date}" }, { at }, "uk", {
        timeZone: "UTC",
      });

    for (const at of [NOON, new Date(NOON)]) {
      for (const id of ["plain", "number", "counted", "both"]) {
        expect(() => sayPaid(id, at)).toThrow(/is a date|does not fit/);
      }

      expect(sayPaid("time", at)).toBe("Сплачено о 12:30");
      expect(sayPaid("missing", at)).toBe("Paid 10 січ. 2027 р.");
    }

    expect(() => say("Paid {at}", { at: new Date(NOON) })).toThrow("is a date");
    expect(say("Paid {sum}", { sum: 5 })).toBe("Paid 5");
  });

  test("a date may choose the words too, and a text of the code that cannot be read stops no translation", () => {
    const text = "{at, select, 0 {never} other {{at, date}}}";

    expect(say(text, { at: 0 })).toBe("never");
    expect(say(text, { at: NOON })).toBe("Jan 10, 2027");

    const { load, format } = open();

    load("uk", { Hi: "Привіт, {name}" });

    expect(
      format({ id: "Hi", text: "Hi, {name" }, { name: "Ada" }, "uk", {
        timeZone: undefined,
      }),
    ).toBe("Привіт, Ada");
  });

  test("a server with many time zones reads a text once", () => {
    const { format } = open();
    const read = vi.spyOn(I18n.prototype, "setMessagesCompiler");
    const [first, ...others] = Intl.supportedValuesOf("timeZone").slice(0, 50);

    const say = (timeZone?: string) =>
      format({ id: "a", text: "Open" }, {}, "uk", { timeZone });

    say(first);

    const once = read.mock.calls.length;

    others.forEach(say);
    expect(read).toHaveBeenCalledTimes(once);
    read.mockRestore();
  });

  test("where '# begins a quote, which the types refuse as unclear", () => {
    const values = { id: 5, count: 2 };

    expect(() => say("Order '#{id}'", values)).toThrow("escape");
    expect(say("Order '#'{id}", values)).toBe("Order '#'5");
    expect(say("Order ''#{id}''", values)).toBe("Order '#5'");
    expect(say("{count, plural, other {'#{id}'}}", values)).toBe("#{id}");
    expect(say("{count, plural, other {''#{id}''}}", values)).toBe("'25'");
    expect(say("{count, plural, other {'#'{id}}}", values)).toBe("#5");
  });

  test("a time follows the time zone of a page", () => {
    const text = "{at, time, short}";

    expect(say(text, { at: NOON }, "uk", "Europe/Kyiv")).toBe("14:30");
    expect(say(text, { at: NOON }, "uk", "UTC")).toBe("12:30");
  });

  test("native has an instance for each language", () => {
    const session = open();

    session.load("uk", { Open: "Відчинено" });

    expect(session.native.get("uk")?.locale).toBe("uk");
    expect(session.native.get("uk")?._("Open")).toBe("Відчинено");
    expect(session.native.get("de")).toBe(undefined);
  });

  test("a value that chooses a form still chooses it in a pseudo language", async () => {
    const errors: GlossError[] = [];
    const text = "{who, select, a {her} other {them}} {name}";

    const gloss = new Gloss({
      source: "en",
      adapter: lingui(),
      // Without `other`, so a value with marks around it fits nothing.
      languages: { uk: { [text]: "{who, select, a {її}} {name}" } },
      pseudo: "long",
      onError: (error) => {
        errors.push(error);
      },
    });

    const { t } = await gloss.in("uk");

    expect(t(text, { who: "a", name: "Ada" })).toBe("[її Ada~~~]");
    expect(gloss.t(text, { who: "a", name: "Ada" })).toBe("[ĥéŕ Ada~~~]");
    expect(errors).toEqual([]);
  });
});
