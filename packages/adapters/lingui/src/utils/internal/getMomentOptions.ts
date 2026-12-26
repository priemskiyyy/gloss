type Options = Intl.DateTimeFormatOptions;
type Styles = Map<string, Options>;

const day: Options = { day: "numeric", month: "short", year: "numeric" };
const time: Options = { hour: "numeric", minute: "numeric", second: "numeric" };
const withZone: Options = { ...time, timeZoneName: "short" };

const isOptions = (format: unknown): format is Options =>
  typeof format === "object" && format !== null;

// What Lingui means by a style. A test compares each of them with Lingui itself.
const styles: { date: Styles; time: Styles } = {
  date: new Map([
    ["short", { ...day, month: "numeric" }],
    ["long", { ...day, month: "long" }],
    ["full", { ...day, month: "long", weekday: "long" }],
  ]),
  time: new Map([
    ["short", { hour: "numeric", minute: "numeric" }],
    ["long", withZone],
    ["full", withZone],
  ]),
};

/** Lingui takes a style or options, and a time zone only as one of the options. */
export const getMomentOptions = (
  kind: "date" | "time",
  format: unknown,
  timeZone: string,
): Options => {
  if (isOptions(format)) {
    return { ...format, timeZone };
  }

  const usual = kind === "date" ? day : time;

  return { ...(styles[kind].get(String(format)) ?? usual), timeZone };
};
