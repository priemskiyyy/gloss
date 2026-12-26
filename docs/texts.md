---
title: "Writing texts"
description: "Values, plurals, choices, dates, tags, meanings and notes for translators."
---

# Writing texts

This page writes texts as ICU does, with the Lingui adapter. [The same with i18next](adapters.md#i18next).

The text stands in the code, as a whole and in quotes. `gloss extract` has to find it, and a translator has to understand it. So a text that is put together while the app runs does not compile:

```ts expect-error=TS2345
import { gloss } from "src/gloss";

declare const status: string;

gloss.t(`Your order is ${status}`);
```

```ts
// src/gloss.ts
import { Gloss } from "@priemskiyyy/gloss";
import { lingui } from "@priemskiyyy/gloss-lingui";

export const gloss = new Gloss({
  source: "en",
  adapter: lingui(),
  languages: { uk: () => import("src/languages/uk.json") },
});
```

Write a [choice](#choices) instead, or one text for each case.

## Values

```ts
import { gloss } from "src/gloss";

const { t, format } = gloss;

t("Hello {name}", { name: "Ada" });
t("{name} has paid {sum}", {
  name: "Ada",
  sum: format.number(12.5, { style: "currency", currency: "EUR" }),
});
```

A value is a string or a number. `undefined`, `null` and an object do not compile, because somebody would read them. What a value holds is never read as code, so `<b>`, `{name}` and `$&` stay as they were typed.

## Plurals

```ts
import { gloss } from "src/gloss";

gloss.t("{count, plural, one {# day} other {# days}}", { count: 5 });
gloss.t("{count, plural, =0 {Nothing here} one {# thing} other {# things}}", {
  count: 0,
});
gloss.t(
  "You came {place, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}",
  {
    place: 2,
  },
);
```

`#` is the number, as the language writes it. `other` has to be there. Write only the forms of your own language: Ukrainian has four and Arabic six, and `gloss check` tells the translator which ones are missing.

Put the whole sentence into the text, and not only the word that changes. Other languages change more than one.

## Choices

```ts
import { gloss } from "src/gloss";

declare const role: "OWNER" | "MEMBER";

gloss.t("{role, select, OWNER {You own this shop} other {You work here}}", {
  role,
});
```

`other` stands for everything that you do not know yet, such as a role that a new server sends to an old app.

For a closed list, a function reads better, and it does not compile when a case is forgotten:

```ts
import type { T } from "@priemskiyyy/gloss-react";
import { match } from "ts-pattern";

type Role = "OWNER" | "MEMBER";

export const formatRole = (role: Role, t: T) =>
  match(role)
    .with("OWNER", () => t("Owner"))
    .with("MEMBER", () => t("Member"))
    .exhaustive();
```

`T` is the type of `t`. Call the parameter `t` too, or `gloss extract` does not find the texts.

## Numbers, dates and lists

`format` writes them as the language does. The options are those of `Intl`:

```ts
import { gloss } from "src/gloss";

const { format, t } = gloss;
const at = new Date();

format.number(1234.5); // 1,234.5
format.date(at, { dateStyle: "long" }); // December 24, 2026
format.relative(at); // now
format.list(["Ada", "Grace"]); // Ada and Grace

t("Paid {when}", { when: format.relative(at) });
```

`format.relative` picks the largest unit that fits. From a day on it counts as a calendar does, in the time zone of the page, so "yesterday" is never the day before yesterday.

A text may also format a value itself, as in `{at, date, long}`, `{at, time, short}`, `{share, number, percent}` and `{at, date, ::yMMMd}`. Then the translator may choose another way of writing.

## Tags

A tag is a function in your code. It gets the words that stand in it, and gives what should be shown:

```tsx
import { useGloss } from "@priemskiyyy/gloss-react";

export const Terms = () => {
  const { t } = useGloss();

  return (
    <p>
      {t("Read the <link>terms</link> first,<br/>or <b>ask us</b>", {
        link: (words) => <a href="/terms">{words}</a>,
        b: (words) => <strong>{words}</strong>,
        br: () => <br />,
      })}
    </p>
  );
};
```

Translators can move a tag, and never decide where a link leads. What stands in a translation and not in your code is not HTML: of a tag that your code does not know, only the words are shown, and `gloss check` tells it.

A text without tags is a string, so it fits into `placeholder`, `title` and `aria-label`.

## The same word with two meanings

"Open" is a button here and a state there, and most languages have two words for that. Say which one is meant:

```ts
import { gloss } from "src/gloss";

gloss.t.as("verb", "Open");
gloss.t.as("state", "Open");
```

The first argument is only for people and for the file. Nobody sees it in the app.

## Notes for translators

A comment that begins with `Translators:` goes along with the next text below it, into `gloss.lock.json` and to your model:

```tsx
import { useGloss } from "@priemskiyyy/gloss-react";

export const Save = () => {
  const { t } = useGloss();

  return (
    <footer>
      {/* Translators: on a button that is 80 pixels wide */}
      <button type="submit">{t("Save changes")}</button>
    </footer>
  );
};
```

## Signs that mean something

| To show         | Write                                                      |
| --------------- | ---------------------------------------------------------- |
| an apostrophe   | `Don't`. Two of them, `''`, are one, too                   |
| a brace         | `'{'` and `'}'`                                            |
| `#` in a plural | `'#'`                                                      |
| `<` and `>`     | as they are, `1 < 2`. Only a name right after `<` is a tag |
| a tag, as text  | a value: `t("Paste it before {tag}", { tag: "</body>" })`  |

An apostrophe right before a brace switches it off. So `'{name}'` shows the word `{name}` and no value. That is the mistake translators make most often, and `gloss check` finds it.
