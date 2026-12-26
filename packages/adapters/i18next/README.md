# @priemskiyyy/gloss-i18next

Texts for [Gloss](https://github.com/priemskiyyy/gloss#readme) as [i18next](https://www.i18next.com) writes them.

> Not published yet, and not seen on a real phone. [What was checked](https://github.com/priemskiyyy/gloss/blob/main/docs/verification.md).

```ts
import { Gloss } from "@priemskiyyy/gloss";
import { i18next } from "@priemskiyyy/gloss-i18next";

const gloss = new Gloss({
  source: "en",
  adapter: i18next(),
  languages: {
    en: {
      "{{count}} days_one": "{{count}} day",
      "{{count}} days_other": "{{count}} days",
    },
    uk: () => import("src/languages/uk.json"),
  },
});

gloss.t("Hello {{name}}", { name: "Ada" });
gloss.t("{{count}} days", { count: 5 });
gloss.t("{{sum, currency(EUR)}}", { sum: 12.5 });
```

Each form of a plural has an entry of its own, also in the language of your code. `gloss add en` makes that file.

`i18next({ sdk })` takes an instance of yours, with its formatters. `gloss.native` is that instance.

i18next leaves a value empty that is not there, and says nothing. This adapter throws instead, and Gloss shows the text of your code. [What it cannot do](https://github.com/priemskiyyy/gloss/blob/main/docs/adapters.md#i18next).
