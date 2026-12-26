import { loosenFormat } from "src/laws/loosenFormat.fixture";
import { createFormat } from "src/utils/internal/createFormat";
import { afterEach, describe, expect, test, vi } from "vitest";

const NOON = Date.UTC(2027, 0, 10, 12);
const MINUTE = 60_000;
const DAY = 1440 * MINUTE;

const create = (language: string, timeZone = "UTC", now = NOON) =>
  createFormat({ language, timeZone }, { now: () => now, tell: () => {} });

const plain = (words: string) => words.replaceAll(/[\u00A0\u202F]/g, " ");

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("createFormat", () => {
  test("numbers, dates and lists of the language", () => {
    const { number, date, list } = create("uk", "UTC");

    expect(plain(number(1234.5))).toBe("1 234,5");
    expect(plain(number(1234.5, { style: "currency", currency: "UAH" }))).toBe(
      "1 234,50 ₴",
    );
    expect(date(NOON)).toBe("10 січ. 2027 р.");
    expect(date(new Date(NOON), { dateStyle: "long" })).toBe(
      "10 січня 2027 р.",
    );
    expect(list(["а", "б", "в"])).toBe("а, б і в");
    expect(create("en").list(["a", "b"], { type: "disjunction" })).toBe(
      "a or b",
    );
  });

  test("a date follows the time zone of the page, and an option wins", () => {
    const { date } = create("en", "Pacific/Kiritimati");

    expect(date(NOON)).toBe("Jan 11, 2027");
    expect(date(NOON, { timeZone: "UTC", dateStyle: "medium" })).toBe(
      "Jan 10, 2027",
    );
  });

  test.each([
    [0, "now"],
    [400, "now"],
    [-9_000, "9 seconds ago"],
    [59.4 * 1000, "in 59 seconds"],
    [59.6 * 1000, "in 1 minute"],
    [59.6 * MINUTE, "in 1 hour"],
    [23.6 * 60 * MINUTE, "tomorrow"],
    [34 * 60 * MINUTE, "tomorrow"],
    [35.9 * 60 * MINUTE, "tomorrow"],
    [36 * 60 * MINUTE, "in 2 days"],
    [-DAY, "yesterday"],
    [3 * DAY, "in 3 days"],
    [7 * DAY, "next week"],
    [-7 * DAY, "last week"],
    [10 * DAY, "in 1 week"],
    [40 * DAY, "next month"],
    [400 * DAY, "next year"],
    [-800 * DAY, "2 years ago"],
  ])("%d milliseconds from now is %s", (distance, words) => {
    expect(create("en").relative(NOON + distance)).toBe(words);
    expect(create("en").relative(new Date(NOON + distance))).toBe(words);
  });

  test("days are those of a calendar, in the time zone of the page", () => {
    const evening = Date.UTC(2027, 0, 10, 22);
    const inTwoDays = Date.UTC(2027, 0, 12, 8);

    expect(create("en", "UTC", evening).relative(inTwoDays)).toBe("in 2 days");
    expect(create("de", "UTC", evening).relative(inTwoDays)).toBe("übermorgen");
    // There it is the 11th already, and the 12th comes next.
    expect(
      create("en", "Pacific/Kiritimati", evening).relative(inTwoDays),
    ).toBe("tomorrow");
  });

  test("a day that is not over yet is told in hours", () => {
    const early = Date.UTC(2027, 0, 10, 0, 5);
    const late = Date.UTC(2027, 0, 10, 23, 55);

    expect(create("en", "UTC", early).relative(late)).toBe("in 24 hours");
    expect(create("en", "UTC", late).relative(early)).toBe("24 hours ago");
  });

  test("the next month and the next year are those of a calendar too", () => {
    const newYear = Date.UTC(2027, 0, 1, 12);
    const oldYear = Date.UTC(2027, 11, 31, 12);
    const { relative } = create("en", "UTC", newYear);

    expect(relative(Date.UTC(2027, 1, 5))).toBe("next month");
    expect(relative(Date.UTC(2027, 0, 31, 23))).toBe("in 4 weeks");
    expect(create("en", "UTC", oldYear).relative(Date.UTC(2029, 0, 20))).toBe(
      "in 1 year",
    );
    expect(create("en", "UTC", oldYear).relative(Date.UTC(2028, 1, 3))).toBe(
      "in 1 month",
    );
  });

  test("what is no date and no number is told, and never shown", () => {
    const tell = vi.fn();

    const { number, date, relative, list } = loosenFormat(
      createFormat(
        { language: "en", timeZone: "UTC" },
        { now: () => NOON, tell },
      ),
    );

    expect(number(Number.NaN)).toBe("");
    expect(number(undefined)).toBe("");
    expect(number(null)).toBe("");
    expect(number("")).toBe("");
    expect(number("12.5")).toBe("12.5");
    expect(date(new Date(Number.NaN))).toBe("");
    expect(date(undefined)).toBe("");
    expect(date(null)).toBe("");
    expect(date(1e20)).toBe("");
    expect(date("2027-01-10")).toBe("Jan 10, 2027");
    expect(relative(new Date(Number.NaN))).toBe("");
    expect(relative(null)).toBe("");
    expect(list(["a", undefined, "b"])).toBe("a and b");
    expect(list(null)).toBe("");
    expect(tell).toHaveBeenCalledTimes(12);
    expect(tell).toHaveBeenCalledWith(
      expect.objectContaining({
        code: "value-wrong",
        language: "en",
        message: "Gloss: format.number got nothing that can be shown.",
      }),
    );
  });

  test("the options of a distance are those of Intl", () => {
    expect(create("en").relative(NOON + DAY, { style: "narrow" })).toBe(
      "in 1d",
    );
  });

  test("each formatter is made once, because phones are slow at it", () => {
    const { NumberFormat } = Intl;

    const make = vi
      .spyOn(Intl, "NumberFormat")
      .mockImplementation(function make(...options) {
        return new NumberFormat(...options);
      });

    const { number } = create("en");

    number(1);
    number(2);
    number(3, { style: "percent" });
    number(4, { style: "percent" });

    expect(make).toHaveBeenCalledTimes(2);
  });

  test("a phone without distances and lists says what to install", () => {
    vi.stubGlobal("Intl", {
      ...Intl,
      NumberFormat: Intl.NumberFormat,
      DateTimeFormat: Intl.DateTimeFormat,
      RelativeTimeFormat: undefined,
      ListFormat: undefined,
    });

    const { number, relative, list } = create("en");

    expect(number(1)).toBe("1");
    expect(() => relative(NOON)).toThrow("no Intl.RelativeTimeFormat");
    expect(() => list(["a"])).toThrow("no Intl.ListFormat");
  });
});
