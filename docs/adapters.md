---
title: "Adapters"
description: "Lingui, i18next, or one of your own, and what each of them cannot do."
---

# Adapters

An adapter turns a text and its values into words. It decides how texts are written. Everything else is the same: types, switching, falling back and commands.

|                | `lingui()`                                    | `i18next()`                                  |
| -------------- | --------------------------------------------- | -------------------------------------------- |
| A value        | `Hello {name}`                                | `Hello {{name}}`                             |
| A plural       | `{count, plural, one {# day} other {# days}}` | `{{count}} days`, with a form for each entry |
| A choice       | `{role, select, admin {All} other {Some}}`    | none. Write one text for each case           |
| A date         | `{at, date, long}`                            | `{{at, datetime(dateStyle: long)}}`          |
| Another text   | no                                            | `$t(…)`, in translations only                |
| The source     | needs no file                                 | needs one for texts with `{{count}}`         |
| `gloss.native` | a map from language to Lingui's `I18n`        | the `i18n` of i18next                        |

Take Lingui for a new app. ICU puts a whole sentence with all its forms into one text, and most tools for translators read it. Take i18next when you have texts written its way.

## Lingui

```ts
import { Gloss } from "@priemskiyyy/gloss";
import { lingui } from "@priemskiyyy/gloss-lingui";

export const gloss = new Gloss({
  source: "en",
  adapter: lingui(),
  languages: {},
});
```

Only the core of Lingui is used, and neither its macro nor its command.

## i18next

```ts
import { Gloss } from "@priemskiyyy/gloss";
import { i18next } from "@priemskiyyy/gloss-i18next";
import en from "src/languages/en.json";

export const gloss = new Gloss({
  source: "en",
  adapter: i18next(),
  languages: { en, uk: () => import("src/languages/uk.json") },
});

gloss.t("{{count}} days", { count: 1 }); // 1 day
```

i18next keeps each form of a plural in an entry of its own, also those of your own language. `gloss add en` makes that file, and you fill it in:

```json
{
  "{{count}} days_one": "{{count}} day",
  "{{count}} days_other": "{{count}} days"
}
```

A file that is imported directly, and not by a function, is there for the first render. Without `en` the app would say "1 days", and `gloss check` tells you so.

What it cannot do here:

- **No `context` and no `ordinal`.** Write one text for each case.
- **`$t(…)` does not compile in your code.** In a translation it works.
- A value that is named like an option of `Intl`, such as `style` or `currency`, goes into the format as well. Choose another name.

`i18next()` makes an instance of its own. `i18next({ sdk })` takes yours, with its formatters. Give each Gloss an instance of its own.

## One of your own

This one has no library behind it. It writes texts as i18next does, and knows values, plurals and dates:

```ts
// src/simple.ts
import type { Adapter } from "@priemskiyyy/gloss";

const VALUE = /\{\{\s*(\w+)\s*\}\}/g;

export const simple = (): Adapter<"i18next", null> => ({
  name: "simple",
  syntax: "i18next",
  open: () => {
    const catalogs = new Map<string, Map<string, string>>();

    return {
      native: null,
      load: (language, catalog) => {
        catalogs.set(language, new Map(Object.entries(catalog)));
      },
      format: ({ id, text }, values, language, { timeZone }) => {
        const write = (value: unknown) => {
          if (typeof value === "string") {
            return value;
          }

          if (typeof value === "number") {
            return new Intl.NumberFormat(language).format(value);
          }

          if (value instanceof Date) {
            return new Intl.DateTimeFormat(language, {
              dateStyle: "short",
              timeStyle: "short",
              timeZone,
            }).format(value);
          }

          throw new Error("A value is not there, or nobody could read it.");
        };

        const form =
          typeof values.count === "number"
            ? new Intl.PluralRules(language).select(values.count)
            : "other";

        const catalog = catalogs.get(language);
        const words = catalog?.get(`${id}_${form}`) ?? catalog?.get(id) ?? text;

        if (/\{\{|\}\}/.test(words.replaceAll(VALUE, ""))) {
          throw new Error("A brace does not begin or does not end.");
        }

        return words.replaceAll(VALUE, (_, name: string) =>
          write(values[name]),
        );
      },
    };
  },
});
```

- `syntax` says how your texts are written, `icu` or `i18next`. The types and the command read them that way.
- `open` is called once for each Gloss, so two of them never share anything.
- `load` gets the texts of one language, from id to words. A second call for the same language takes the place of the first.
- `format` says a text in the language that it is given, whatever is shown at the moment, and in the time zone of the page. Without one it is that of the device.
- **`format` throws when the text is broken, or when a value is missing, `undefined` or `null`.** Gloss then shows the source. An adapter that shows something halfway right is the only thing that Gloss cannot repair. `0` and `""` are values like any other.

`testGlossAdapter` says whether yours keeps what Gloss relies on, in 18 tests. `write` has the same few texts as your adapter reads them:

```ts
import { testGlossAdapter } from "@priemskiyyy/gloss/testing";
import { simple } from "src/simple";

testGlossAdapter({
  name: "simple",
  create: () => simple(),
  write: {
    // "Hello {{name}}" and "Hallo {{name}}".
    hello: (greeting) => `${greeting} {{name}}`,
    // One text that counts by `count`, and its Ukrainian forms under the id "days".
    days: {
      text: "{{count}} days",
      uk: {
        days_one: "{{count}} день",
        days_few: "{{count}} дні",
        days_many: "{{count}} днів",
        days_other: "{{count}} дня",
      },
      // The same without the form for 5.
      withoutMany: {
        days_one: "{{count}} день",
        days_few: "{{count}} дні",
        days_other: "{{count}} дня",
      },
    },
    // A date and its time, by `at`.
    moment: "{{at}}",
    // What your adapter cannot read, and has to refuse.
    broken: ["Hello {{name", "Hello name}}"],
  },
});
```

`lingui()` and `i18next()` pass the same tests.
