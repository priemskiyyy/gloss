---
title: "Getting started"
description: "From an empty app to a second language, step by step."
---

# Getting started

You need TypeScript 6 or newer with `strict`, and Node 22.18 or newer for the command.

> Nothing has been published yet. The names below are those of the first release.

## 1. Install

```sh
pnpm add @priemskiyyy/gloss @priemskiyyy/gloss-react @priemskiyyy/gloss-lingui @lingui/core @lingui/message-utils
pnpm add -D @priemskiyyy/gloss-cli
```

Do you know i18next better? Take `@priemskiyyy/gloss-i18next` and `i18next` in place of the three Lingui packages. [What is different](adapters.md).

## 2. Make a Gloss

`source` is the language of the texts in your code. It needs no file, so begin without any other language:

```ts
// src/gloss.ts
import { browser, Gloss } from "@priemskiyyy/gloss";
import { lingui } from "@priemskiyyy/gloss-lingui";

export const gloss = new Gloss({
  source: "en",
  adapter: lingui(),
  languages: {},
  storage: localStorage,
  detect: browser(),
  onError: (error) => console.error(error),
});

declare module "@priemskiyyy/gloss-react" {
  interface Register {
    gloss: typeof gloss;
  }
}
```

The last lines tell the hooks which languages there are and how your texts are written. Write them once, next to the Gloss.

These samples import from `src/…`. Write `./gloss` if you like that better, or tell both TypeScript and Vite about it: `"paths": { "src/*": ["./src/*"] }` in `tsconfig.json`, and `resolve: { tsconfigPaths: true }` in `vite.config.ts`.

| Option      | What it is for                                                                                                                                                                                    |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `languages` | the other languages, each with a function that brings its file, or with the file itself. `{}` while there is only one                                                                             |
| `storage`   | keeps what somebody chose. `localStorage` fits, and so does AsyncStorage. `cookie()` for [a server](servers.md)                                                                                   |
| `detect`    | the language to begin with, before somebody picks one: `browser()`, `phone(getLocales)`, `address()` for a link with `?language=uk`, or a function of yours. With a list, the first answer counts |
| `onError`   | hears what went wrong without anybody seeing it. Send it to your error reporting                                                                                                                  |
| `names`     | the names of the languages, for [phones](phones.md)                                                                                                                                               |
| `keys`      | for an app [with keys](keys.md)                                                                                                                                                                   |
| `pseudo`    | a language for [testing](testing.md#longer-words-and-the-other-direction)                                                                                                                         |
| `now`       | the clock of `format.relative`, for a test that needs the same "yesterday" every day                                                                                                              |

What the device says is never kept as a choice. Only `set` is.

## 3. Render

```tsx
// src/main.tsx
import { GlossProvider } from "@priemskiyyy/gloss-react";
import { createRoot } from "react-dom/client";
import { gloss } from "src/gloss";
import { App } from "src/App";

await gloss.start();

createRoot(document.body).render(
  <GlossProvider gloss={gloss}>
    <App />
  </GlossProvider>,
);
```

`start` reads the choice, or asks `detect`, and loads the file. It never throws. When the file does not come, your own texts are shown.

It waits for as long as your storage and your file take. When yours may hang, render after a while of your own: `await Promise.race([gloss.start(), wait(2000)])`. The words come later, and everything changes at once.

## 4. Write a text

```tsx
// src/App.tsx
import { useGloss } from "@priemskiyyy/gloss-react";

export const App = () => {
  const { t } = useGloss();

  return (
    <main>
      <h1>{t("Your cart")}</h1>
      <p>
        {t("{count, plural, one {# thing} other {# things}}", { count: 3 })}
      </p>
    </main>
  );
};
```

[Everything a text can hold](texts.md).

## 5. Add a language

Tell the command where things are, in a file next to `package.json`:

```ts
// gloss.config.ts
import { config } from "@priemskiyyy/gloss-cli";
import { lingui } from "@priemskiyyy/gloss-lingui";

export default config({
  code: "src",
  catalogs: "src/languages",
  source: "en",
  adapter: () => lingui(),
});
```

Then:

```sh
pnpm gloss add uk
```

It writes three files into `src/languages`. Commit all of them.

| File              | For                                                                                    |
| ----------------- | -------------------------------------------------------------------------------------- |
| `uk.json`         | the translator: your text on the left, and an empty place on the right                 |
| `gloss.lock.json` | the command: which files show a text, its note, and which translations wait for a look |
| `languages.json`  | phones: what each language is called in each language                                  |

Now the file is there, and the Gloss may know of it:

```ts
import { browser, Gloss } from "@priemskiyyy/gloss";
import { lingui } from "@priemskiyyy/gloss-lingui";

export const gloss = new Gloss({
  source: "en",
  adapter: lingui(),
  languages: { uk: () => import("src/languages/uk.json") },
  storage: localStorage,
  detect: browser(),
  onError: (error) => console.error(error),
});
```

Fill in `uk.json`, or let [your model](commands.md#gloss-translate) do it. A place that is still empty shows your own text. Then ask whether everything is right:

```sh
pnpm gloss check
```

When you change the code, `pnpm gloss extract` brings the files up to date.

## 6. Put it into CI

```sh
pnpm gloss check
```

It exits with 1 when there is something to do: a text without a translation, a translation that cannot be shown, one that waits for a look, or code that changed after the last `gloss extract`. [Everything it finds](commands.md#gloss-check).
