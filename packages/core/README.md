# @priemskiyyy/gloss

The core of [Gloss](https://github.com/priemskiyyy/gloss#readme): translations without keys and without a build plugin. It depends on nothing, and touches neither `window` nor `document`.

> Not published yet, and not seen on a real phone. [What was checked](https://github.com/priemskiyyy/gloss/blob/main/docs/verification.md).

```ts
import { browser, Gloss } from "@priemskiyyy/gloss";
import { lingui } from "@priemskiyyy/gloss-lingui";

const gloss = new Gloss({
  source: "en",
  adapter: lingui(),
  languages: { uk: () => import("src/languages/uk.json") },
  storage: localStorage,
  detect: browser(),
  onError: ({ code, language, text }) => console.error(code, language, text),
});

await gloss.start();

gloss.t("Hello {name}", { name: "Ada" });
gloss.t("{count, plural, one {# day} other {# days}}", { count: 5 });

const switched = await gloss.language.set("uk");

if (switched.status === "failed") {
  console.error(switched.error.message);
}

const email = await gloss.in("uk", { timeZone: "Europe/Kyiv" });

email.t("See you {when}", { when: email.format.relative(Date.now()) });
```

A forgotten value, a misspelt tag and an unknown language do not compile. A translation that is missing or broken is replaced by the text of the code, and `onError` hears of it once.

| Import                       | What it has                                                                                                                     |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `@priemskiyyy/gloss`         | `Gloss`, `GlossError`, and who says what somebody reads: `browser()`, `phone(getLocales)`, `address()`                          |
| `@priemskiyyy/gloss/testing` | `every` for a page in each language, `hardTexts` for values that nobody expected, `testGlossAdapter` for an adapter of your own |
| `@priemskiyyy/gloss/mock`    | `createMockFile` for a file that is slow or never comes, `createMockAdapter` for tests without Lingui and i18next               |
| `@priemskiyyy/gloss/tools`   | what the command is built on                                                                                                    |

You also need an adapter: [Lingui](https://github.com/priemskiyyy/gloss/tree/main/packages/adapters/lingui) or [i18next](https://github.com/priemskiyyy/gloss/tree/main/packages/adapters/i18next). For React there are [hooks](https://github.com/priemskiyyy/gloss/tree/main/packages/react), and for the files a [command](https://github.com/priemskiyyy/gloss/tree/main/packages/cli).
