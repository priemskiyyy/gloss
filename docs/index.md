---
title: "What Gloss is"
description: "Translations for React, React Native and servers, without keys and without a build plugin."
---

# What Gloss is

You write a text where you use it:

```tsx
import { useGloss } from "@priemskiyyy/gloss-react";

export const Greeting = ({ name }: { name: string }) => {
  const { t } = useGloss();

  return <h1>{t("Hello {name}", { name })}</h1>;
};
```

Everything else follows from that line:

- **The types.** The compiler reads `{name}` out of the text. Forget it, and the error says so.
- **The files for translators.** `gloss extract` reads the code and writes one file for each language, from text to text.
- **The check in CI.** `gloss check` tries every translation with many numbers and every choice, and finds what is missing or wrong before anybody sees it.

There are no keys to invent, no macro and no plugin for Babel or SWC. The language of your code needs no file at all.

## What nobody will see

People make mistakes in translations, and so do programs and models. Gloss expects them. When a translation is missing, does not parse, lost a value, was cut off in the middle of a tag or is empty, the text of your code is shown in its place. `onError` hears of it, once for each text and never with a value in it.

`gloss stress` tries this on your own texts. It breaks every translation at random, says it with values that nobody expected, and looks for code or an empty place in what somebody would read.

## What it is made of

The rules of plurals, dates and numbers are not written again. [Lingui](https://lingui.dev) and [i18next](https://www.i18next.com) do that work behind an adapter, and you choose whose way of writing you like. Gloss adds the types, the loading, the switching, the falling back and the commands.

|                     | Where                                                        |
| ------------------- | ------------------------------------------------------------ |
| React, React Native | `useGloss()` for the words, `useLanguage()` for the settings |
| A server            | `await gloss.in("uk")`: one page, one language               |
| Anywhere else       | `gloss.t("Hello {name}", { name })`                          |

## What it is not

There is no website for translators, no language in the address of a page, and no translating while the app runs. For Vue, Svelte and Solid there is no package.

Next: [how to start](getting-started.md).
