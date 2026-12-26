import type { Format } from "src/types/Format";
import type { Place } from "src/types/internal/Place";
import { createCache } from "src/utils/common/createCache";
import { GlossError } from "src/utils/GlossError";
import { toDate } from "src/utils/internal/toDate";

type Unit = { name: Intl.RelativeTimeFormatUnit; seconds: number };

const DAY = 86_400;

const UNITS: [Unit, ...Unit[]] = [
  { name: "second", seconds: 1 },
  { name: "minute", seconds: 60 },
  { name: "hour", seconds: 3_600 },
  { name: "day", seconds: DAY },
  { name: "week", seconds: 7 * DAY },
  { name: "month", seconds: 30 * DAY },
  { name: "year", seconds: 365 * DAY },
];

/** The largest unit that fits at least once, after rounding: 59.6 minutes are an hour. */
const measure = (seconds: number) => {
  let [best] = UNITS;

  for (const unit of UNITS) {
    const rounded = Math.round(Math.abs(seconds) / best.seconds) * best.seconds;

    if (rounded >= unit.seconds) {
      best = unit;
    }
  }

  return {
    value: Math.round(seconds / best.seconds),
    unit: best.name,
    isClock: best.seconds < DAY,
  };
};

/** No number would show as `NaN`, and nothing at all as 0. */
const isNumber = (value: unknown) =>
  value !== null && value !== "" && !Number.isNaN(Number(value));

const isText = (value: unknown) => typeof value === "string";

export const createFormat = (
  { language, timeZone }: Place,
  { now, tell }: { now: () => number; tell: (error: GlossError) => void },
): Format => {
  const need = (name: "RelativeTimeFormat" | "ListFormat") => {
    if (Intl[name] === undefined) {
      throw new GlossError({
        code: "device-lacks",
        message: `this device has no Intl.${name}. In React Native, install hermes-intl, or import its polyfill from @formatjs.`,
        language,
      });
    }
  };

  /** The types refuse such a value, but an answer of a server knows no types, and `Intl` would end the page. */
  const sayNothing = (name: keyof Format) => {
    tell(
      new GlossError({
        code: "value-wrong",
        message: `format.${name} got nothing that can be shown.`,
        language,
      }),
    );

    return "";
  };

  const numbers = createCache(
    (options: Intl.NumberFormatOptions | undefined) =>
      new Intl.NumberFormat(language, options),
  );

  const dates = createCache(
    (options: Intl.DateTimeFormatOptions | undefined) =>
      new Intl.DateTimeFormat(language, { timeZone, ...options }),
  );

  const distances = createCache(
    (options: Intl.RelativeTimeFormatOptions | undefined) =>
      new Intl.RelativeTimeFormat(language, options),
  );

  const lists = createCache(
    (options: Intl.ListFormatOptions | undefined) =>
      new Intl.ListFormat(language, options),
  );

  // English writes 1/31/2027, in whatever language the page is.
  const calendars = createCache(
    () =>
      new Intl.DateTimeFormat("en-US", {
        timeZone,
        year: "numeric",
        month: "numeric",
        day: "numeric",
      }),
  );

  const readCalendar = (at: Date) => {
    const [month = 1, day = 1, year = 0] = calendars(undefined)
      .format(at)
      .split("/")
      .map(Number);

    return {
      day: Date.UTC(year, month - 1, day) / DAY / 1000,
      month: year * 12 + month,
      year,
    };
  };

  /** From a day on it counts as a calendar does: 34 hours may be tomorrow, or the day after. */
  const measureCalendar = (at: Date, from: Date) => {
    const [there, here] = [readCalendar(at), readCalendar(from)];
    const days = there.day - here.day;
    const { value, unit } = measure(days * DAY);

    const turned: { [Name in Intl.RelativeTimeFormatUnit]?: number } = {
      day: days,
      week: days / 7,
      month: there.month - here.month,
      year: there.year - here.year,
    };

    // "Next month" is wrong for a day of this one, and for one of the month after the next.
    return { value, unit, isTurned: turned[unit] === value };
  };

  const measureDistance = (at: Date, from: Date) => {
    const seconds = (at.getTime() - from.getTime()) / 1000;
    const { value, unit, isClock } = measure(seconds);

    if (isClock) {
      return { value, unit, isTurned: true };
    }

    const { day } = readCalendar(at);

    // From five past midnight until five to midnight it is still the same day.
    if (day === readCalendar(from).day) {
      const hour: Intl.RelativeTimeFormatUnit = "hour";

      return { value: Math.round(seconds / 3_600), unit: hour, isTurned: true };
    }

    return measureCalendar(at, from);
  };

  return {
    number: (value, options) => {
      if (!isNumber(value)) {
        return sayNothing("number");
      }

      return numbers(options).format(value);
    },
    date: (value, options = { dateStyle: "medium" }) => {
      const at = toDate(value);

      if (at === null) {
        return sayNothing("date");
      }

      return dates(options).format(at);
    },
    relative: (value, options = { numeric: "auto" }) => {
      need("RelativeTimeFormat");

      const at = toDate(value);
      const from = toDate(now());

      if (at === null || from === null) {
        return sayNothing("relative");
      }

      const { unit, isTurned, ...distance } = measureDistance(at, from);

      if (isTurned) {
        return distances(options).format(distance.value, unit);
      }

      return distances({ ...options, numeric: "always" }).format(
        distance.value,
        unit,
      );
    },
    list: (values, options) => {
      need("ListFormat");

      const given = [values].flat();
      const texts = given.filter(isText);

      if (texts.length < given.length) {
        sayNothing("list");
      }

      return lists(options).format(texts);
    },
  };
};
