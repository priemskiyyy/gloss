/** A date out of whatever says one, or `null` when it is none. The answer of a server has dates as strings. */
export const toDate = (value: unknown) => {
  if (
    typeof value !== "number" &&
    typeof value !== "string" &&
    !(value instanceof Date)
  ) {
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date;
};
