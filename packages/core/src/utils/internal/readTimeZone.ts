/** The time zone as this machine writes it, or `null` when it knows none by that name. It often comes from a cookie, so it may be anything. */
export const readTimeZone = (timeZone: string) => {
  try {
    return new Intl.DateTimeFormat("en", { timeZone }).resolvedOptions()
      .timeZone;
  } catch {
    return null;
  }
};
