# @priemskiyyy/gloss-lingui

Texts for [Gloss](https://github.com/priemskiyyy/gloss#readme) as ICU writes them, over [Lingui](https://lingui.dev). It takes only the core of Lingui, and neither its macro nor its command.

> Not published yet, and not seen on a real phone. [What was checked](https://github.com/priemskiyyy/gloss/blob/main/docs/verification.md).

```ts
import { Gloss } from "@priemskiyyy/gloss";
import { lingui } from "@priemskiyyy/gloss-lingui";

const gloss = new Gloss({
  source: "en",
  adapter: lingui(),
  languages: { uk: () => import("src/languages/uk.json") },
});

gloss.t("{count, plural, one {# day} other {# days}}", { count: 5 });
gloss.t("{role, select, admin {All} other {Some}}", { role: "admin" });
gloss.t("Paid on {at, date, long}", { at: new Date() });
```

`gloss.native` is a map from each language to Lingui's own `I18n`.

Lingui shows the code of a text that it cannot read. This adapter throws instead, and Gloss shows the text of your code. It also puts the number where Lingui leaves a `#` standing: in a `select` inside of a `plural`.

It needs `@lingui/core` and `@lingui/message-utils` 6, and React Native 0.75 or newer on phones. [Writing texts](https://github.com/priemskiyyy/gloss/blob/main/docs/texts.md) shows everything that a text can hold.
