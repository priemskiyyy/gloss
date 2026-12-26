import { Gloss } from "@priemskiyyy/gloss";
import { lingui } from "@priemskiyyy/gloss-lingui";
import { report } from "src/report";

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

const start = () => {
  try {
    const gloss = new Gloss({ source: "en", adapter: lingui(), languages: {} });

    return gloss.t("Hello {name}", { name: "Ada" });
  } catch (error) {
    return String(error);
  }
};

// The engine as it is, without any polyfill.
report({
  lacking: PARTS.filter((part) => typeof Intl !== "object" || !(part in Intl)),
  said: start(),
});
