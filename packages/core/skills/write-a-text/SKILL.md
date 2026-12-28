---
name: write-a-text
description: "Use when code with `@priemskiyyy/gloss` shows words to people: adding or changing a text in React, React Native or on a server, plurals, choices, dates and links in a text, a language picker, a new language, and whatever `gloss check` complains about. Not for translating by hand what `gloss translate` can do, and not for writing an adapter."
metadata:
  purpose: "Teach how to write a text where it is used, so that the compiler, the command and a translator understand it, and which command to run afterwards."
  type: core
  library: "@priemskiyyy/gloss"
  library_version: "0.1.1"
sources:
  - src/types/Translate.ts
  - src/types/GlossOptions.ts
  - src/utils/Gloss.ts
  - priemskiyyy/gloss:docs/texts.md
  - priemskiyyy/gloss:docs/commands.md
  - priemskiyyy/gloss:docs/testing.md
requires: []
---

# Writing a text

## Rules

- Write the text itself, whole and in quotes: `t("Your cart")`. Never a variable, a `+` or a template with `${}`. Nobody could translate it.
- Take `t` from `useGloss()` in the component, and keep its name. `gloss extract` looks for `t`.
- Never call `t` at the top of a file. That line runs once, and stays in the first language.
- Write only the language of the code. **Never fill in or change a translation by hand when `gloss translate` can do it.** Run the commands below instead.
- One text is one sentence with everything in it. Never put a sentence together from two texts.
- Never write a plural with `count === 1 ? … : …`. Other languages have more than two forms.
- Never put HTML into a text. A tag in a text is a function in the code.
- When the compiler complains, believe it. Do not go around it with `as` or `any`: somebody would read the mistake.

Look into `gloss.config.ts` first. `lingui()` writes a value as `{name}`, and `i18next()` as `{{name}}`. With `keys: true` a key comes first: `t("Cart.title", "Your cart")`. What follows is for `lingui()` without keys.

## In a component

```tsx
import { useGloss } from "@priemskiyyy/gloss-react";

type CartProps = {
  name: string;
  count: number;
  role: "admin" | "member";
  sum: number;
  paidAt: Date;
};

export const Cart = ({ name, count, role, sum, paidAt }: CartProps) => {
  const { t, format } = useGloss();

  return (
    <section aria-label={t("Your cart")}>
      <h1>{t("Hello {name}", { name })}</h1>
      <p>
        {t(
          "{count, plural, =0 {Nothing here} one {# thing} other {# things}}",
          {
            count,
          },
        )}
      </p>
      <p>
        {t("{role, select, admin {You may pay} other {Ask your admin}}", {
          role,
        })}
      </p>
      <p>
        {t("{price}, paid {when}", {
          price: format.number(sum, { style: "currency", currency: "EUR" }),
          when: format.relative(paidAt),
        })}
      </p>
      <p>
        {t("Read the <link>terms</link>", {
          link: (words) => <a href="/terms">{words}</a>,
        })}
      </p>
      {/* Translators: the verb, on a button */}
      <button>{t.as("verb", "Open")}</button>
    </section>
  );
};
```

- `other` has to be in every plural and in every choice.
- `t.as("verb", "Open")` is for one word with two meanings. The first argument is only for people.
- In React Native a tag gives a `<Text>`. Nothing else is different.
- A comment with `Translators:` goes along with the next text. Write one when the text alone does not say what is meant, or when there is little space.

## In a function

Hand over `t`, and keep its name:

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

## On a server

One request has one language. Never call `language.set` there:

```ts
import type { Page } from "@priemskiyyy/gloss";

declare const gloss: {
  in: (id: "en" | "uk") => Promise<Page<"icu", false, "en" | "uk">>;
  match: (wanted: string | null) => "en" | "uk";
};

export const writeEmail = async (user: { name: string; language: string }) => {
  const { t } = await gloss.in(gloss.match(user.language));

  return t("Hello {name}", { name: user.name });
};
```

## Afterwards

```sh
npx gloss extract
npx gloss translate
npx gloss check
```

1. `extract` writes the new texts into the files. A text that changed a little keeps its translation.
2. `translate` asks the model of the project. When there is no `model` in `gloss.config.ts`, leave the places empty and tell the person that translations are missing. Do not invent them.
3. `check` has to exit with 0. `waits for somebody to look` is for a person, so **do not run `gloss approve` yourself** unless somebody asked for it.

Commit the files in the folder of the languages together with the code. Never edit `gloss.lock.json`.

## When something is wrong

- **`This text needs {name}`**: pass it after the text.
- **`lost {sum}` or `shows a brace`**: the translation is wrong, and not the code. Often an apostrophe stands in front of a brace.
- **`odd: …`**: it does not fail. Tell the person, and change nothing.
- **`Nothing was written, or the translations of … would be lost`**: many texts are gone from the code. Never run `gloss extract --prune` yourself, unless somebody asked for it. Look first whether the texts were moved or renamed by accident.
- **`is put together while the app runs`**: write one text for each case, or a `select`.
- **A text stays in the old language after a switch**: `t` was called at the top of a file, or `gloss.t` in a component.

## A test

The language of the code needs no file and no mock. Look for the words that people see:

```tsx
import { Gloss } from "@priemskiyyy/gloss";
import { lingui } from "@priemskiyyy/gloss-lingui";
import { expect, test } from "vitest";

test("one thing is no things", () => {
  const { t } = new Gloss({ source: "en", adapter: lingui(), languages: {} });

  expect(
    t("{count, plural, one {# thing} other {# things}}", { count: 1 }),
  ).toBe("1 thing");
});
```
