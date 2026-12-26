import { testGlossAdapter } from "@priemskiyyy/gloss/testing";
import { i18next } from "src/utils/i18next";

const withoutMany = {
  days_one: "{{count}} день",
  days_few: "{{count}} дні",
  days_other: "{{count}} дня",
};

testGlossAdapter({
  name: "i18next",
  create: () => i18next(),
  write: {
    hello: (greeting) => `${greeting} {{name}}`,
    days: {
      text: "{{count}} days",
      uk: { ...withoutMany, days_many: "{{count}} днів" },
      withoutMany,
    },
    moment: "{{at, datetime}}",
    broken: [
      "Hallo {{name",
      "Hallo name}}",
      "Hallo {{somebody}}",
      "Hallo {{name}} $t(nothing)",
    ],
  },
});
