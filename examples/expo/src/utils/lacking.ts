const PARTS = [
  "PluralRules",
  "NumberFormat",
  "DateTimeFormat",
  "RelativeTimeFormat",
  "ListFormat",
  "DisplayNames",
  "Locale",
  "getCanonicalLocales",
];

export const lacking = PARTS.filter((part) => !(part in Intl));
