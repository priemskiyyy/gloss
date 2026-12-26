---
title: "React"
description: "The provider, the two hooks, and what renders when."
---

# React

```ts
// src/gloss.ts
import { browser, Gloss } from "@priemskiyyy/gloss";
import { lingui } from "@priemskiyyy/gloss-lingui";

export const gloss = new Gloss({
  source: "en",
  adapter: lingui(),
  languages: {
    uk: () => import("src/languages/uk.json"),
    de: () => import("src/languages/de.json"),
  },
  storage: localStorage,
  detect: browser(),
});

declare module "@priemskiyyy/gloss-react" {
  interface Register {
    gloss: typeof gloss;
  }
}
```

`Register` tells the hooks how your texts are written, whether they have keys, and which languages there are. Without it the provider does not compile, and says what to write.

## The provider

```tsx
import { GlossProvider } from "@priemskiyyy/gloss-react";
import type { ReactNode } from "react";
import { gloss } from "src/gloss";

export const Providers = ({ children }: { children: ReactNode }) => (
  <GlossProvider gloss={gloss}>{children}</GlossProvider>
);
```

It takes the `gloss` of the app, or one page in one language: `await gloss.in("uk")`. A provider inside of another one wins, so one part of a screen can speak another language, such as a preview of an email.

Wait for `gloss.start()` before you render, and nobody sees the language change.

A screen reader and the browser want to know the language of the page too. Tell them once, next to `start`:

```ts
import { gloss } from "src/gloss";

const tellPage = () => {
  document.documentElement.lang = gloss.language.id;
  document.documentElement.dir = gloss.language.direction;
};

gloss.subscribe(tellPage);
await gloss.start();
tellPage();
```

## `useGloss`

```tsx
import { useGloss } from "@priemskiyyy/gloss-react";

export const Price = ({ sum }: { sum: number }) => {
  const { t, format } = useGloss();

  return (
    <p>
      {t("It costs {price}", {
        price: format.number(sum, { style: "currency", currency: "EUR" }),
      })}
    </p>
  );
};
```

`t` is another function in each language, and the same one as long as the language stays. So `useMemo`, `useEffect` and the React Compiler remember a text exactly as long as it is right. Name it in the dependencies.

Never call `t` at the top of a file. That line runs once, and the words stay in the first language for good:

```tsx
import { useGloss } from "@priemskiyyy/gloss-react";

export const Tabs = () => {
  const { t } = useGloss();

  // Inside the component, and not above it.
  const tabs = [
    { id: "new", title: t("New") },
    { id: "done", title: t("Done") },
  ];

  return tabs.map(({ id, title }) => <h2 key={id}>{title}</h2>);
};
```

A date from `format.date(at)` is in the time zone of whoever looks. `format` never throws while a page renders: a date that is none is an empty word, and `onError` hears of it.

## `useLanguage`

For the settings, and for whatever else is about the language itself:

```tsx
import { useGloss, useLanguage } from "@priemskiyyy/gloss-react";
import { match } from "ts-pattern";

export const Languages = () => {
  const { t } = useGloss();
  const { id, all, direction, status, set } = useLanguage();

  return (
    <fieldset dir={direction}>
      {all.map((language) => (
        <button
          aria-pressed={language.id === id}
          key={language.id}
          onClick={() => set(language.id)}
        >
          {language.name.own} ({language.name.local})
        </button>
      ))}
      {match(status)
        .with({ state: "ready" }, () => null)
        .with({ state: "loading" }, () => <p>{t("One moment")}</p>)
        .with({ state: "failed" }, ({ language }) => (
          <button onClick={() => set(language)}>{t("Try again")}</button>
        ))
        .exhaustive()}
    </fieldset>
  );
};
```

| Field       | What it is                                                                                                    |
| ----------- | ------------------------------------------------------------------------------------------------------------- |
| `id`        | the language that is shown                                                                                    |
| `name`      | `own` is "Українська", for whoever looks for their own. `local` is "Ukrainian", in the language that is shown |
| `direction` | `ltr` or `rtl`                                                                                                |
| `all`       | every language that there is, with its names                                                                  |
| `status`    | `ready`, `loading` or `failed`, with the language that somebody asked for                                     |
| `set`       | shows another language. It answers and never throws                                                           |

`set` answers with a `status`:

- `done`: the language is shown.
- `replaced`: somebody chose another one in the meantime, and that one is shown.
- `failed`: the file did not come. The old language stays, `error` says why, and the next `set` tries again.

**Two hooks, and not one,** because of what renders. A component with `useGloss` renders once for a switch, when the words are there. Only `useLanguage` hears that a file is on its way.

## In a library

There is one `Register`, and it belongs to the app. A package with components and words of its own makes its hooks with [`createGlossReact`](./libraries.md#hooks-of-its-own).

## Without React

`gloss.t` and `gloss.format` say the same words anywhere else, in the language that is shown now. `gloss.subscribe` calls you when `gloss.language` is another one, also when only its `status` changed because a file is on its way. `gloss.dispose` forgets everybody who subscribed, for a Gloss that lives shorter than the app, such as in a test.

A library that asks for a language, such as a calendar, gets `useLanguage().id`.

For another renderer, `gloss.render(join)` gives a `t` whose tags may give anything. `join` puts the parts together. The React package is built on it, and is not much more than that.
