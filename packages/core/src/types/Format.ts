/** Numbers, dates, distances and lists, as the language writes them. The options are those of `Intl`. */
export type Format = {
  number: (value: number, options?: Intl.NumberFormatOptions) => string;
  date: (value: Date | number, options?: Intl.DateTimeFormatOptions) => string;
  /** "in 3 days", "yesterday". */
  relative: (
    value: Date | number,
    options?: Intl.RelativeTimeFormatOptions,
  ) => string;
  /** "a, b, and c". */
  list: (values: string[], options?: Intl.ListFormatOptions) => string;
};
