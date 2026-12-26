import { testGlossAdapter } from "@priemskiyyy/gloss/testing";
import { lingui } from "src/utils/lingui";

const days =
  "{count, plural, one {# день} few {# дні} many {# днів} other {# дня}}";

testGlossAdapter({
  name: "lingui",
  create: lingui,
  write: {
    hello: (greeting) => `${greeting} {name}`,
    days: {
      text: "{count, plural, one {# day} other {# days}}",
      uk: { days },
      withoutMany: { days: days.replace("many {# днів} ", "") },
    },
    moment: "{at, date, long}",
    broken: [
      "Hallo {name",
      "Hallo {name}, {count, plural, one {eins}",
      "Hallo {name, unknown}",
      "Hallo {name, plural}",
      "Hallo {somebody}",
    ],
  },
});
