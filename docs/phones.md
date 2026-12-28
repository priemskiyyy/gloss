---
title: "Phones"
description: "What React Native lacks, and the few lines that bring it."
---

# Phones

> Metro bundles the [example app](https://github.com/priemskiyyy/gloss/tree/main/examples/expo), and Gloss says the same words in Hermes as in Node. It ran on an iPhone 12 Pro and a Samsung Galaxy A14: [what was seen there](verification.md#the-list-for-real-phones).

The components are the same as [on the web](react.md). Only three things are different: what the engine lacks, where the choice is kept, and who says what the phone is set to.

## What the engine lacks

Hermes brings only a part of `Intl`. Without `Intl.PluralRules` nobody can tell "1 day" from "5 days", so `new Gloss` throws when the app starts, and names what to install. You see it in the first second and nobody else ever does.

**With Expo Go, or without native code**, take the polyfills of FormatJS, with a line for each language that you have:

```ts
// src/polyfills.ts
import "@formatjs/intl-locale/polyfill.js";
import "@formatjs/intl-pluralrules/polyfill.js";
import "@formatjs/intl-pluralrules/locale-data/en.js";
import "@formatjs/intl-pluralrules/locale-data/uk.js";
```

**With a development build**, [`hermes-intl`](https://www.npmjs.com/package/hermes-intl) has all parts in native code, and every language: `import "hermes-intl"`.

Import them before anything else, in the file where the app begins.

| Part of `Intl`       | Who needs it                           |
| -------------------- | -------------------------------------- |
| `PluralRules`        | every app. It also needs `Intl.Locale` |
| `RelativeTimeFormat` | `format.relative`                      |
| `ListFormat`         | `format.list`                          |
| `DisplayNames`       | nobody, when you pass `names`          |

What is missing is told by a `GlossError` with the code `device-lacks`, at the first use. `format.relative` and `format.list` throw it. A name does not: `onError` hears of it, and the id of the language is shown, like "fr".

## The Gloss of a phone

```ts
// src/gloss.ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Gloss, phone } from "@priemskiyyy/gloss";
import { lingui } from "@priemskiyyy/gloss-lingui";
import { getLocales } from "expo-localization";
import names from "src/languages/languages.json";

export const gloss = new Gloss({
  source: "en",
  adapter: lingui(),
  languages: { uk: () => import("src/languages/uk.json") },
  storage: AsyncStorage,
  detect: phone(getLocales),
  names,
});

declare module "@priemskiyyy/gloss-react" {
  interface Register {
    gloss: typeof gloss;
  }
}
```

- `phone` also takes `getLocales` of react-native-localize.
- MMKV has other names for the same two functions, so it needs a line around each, as below.
- `names` is the file with the names of the languages, which `gloss extract` writes.
- Metro puts every `import()` into the bundle, so a switch needs no network. A language may also come from your server. Give a function that brings the file.

```ts
import type { KeyValueStoreLike } from "@priemskiyyy/gloss";

// What Gloss needs of an MMKV.
type Mmkv = {
  getString: (key: string) => string | undefined;
  set: (key: string, value: string) => void;
};

export const createStorage = (mmkv: Mmkv): KeyValueStoreLike => ({
  getItem: (key) => mmkv.getString(key),
  setItem: (key, value) => mmkv.set(key, value),
});
```

Lingui's parser needs React Native 0.75 or newer. The compiler of Hermes in older versions refuses its regular expressions.

## Tags are texts in a text

```tsx
import { useGloss } from "@priemskiyyy/gloss-react";
import { Text } from "react-native";

export const Terms = ({ onOpen }: { onOpen: () => void }) => {
  const { t } = useGloss();

  return (
    <Text>
      {t("Read the <link>terms</link>", {
        link: (words) => <Text onPress={onOpen}>{words}</Text>,
      })}
    </Text>
  );
};
```

## From right to left

`useLanguage().direction` says where a language begins. Give it to the outermost view as `style={{ direction }}`. Whatever React Native mirrors only after a restart, such as native navigation, needs `I18nManager.forceRTL` and a reload. That part is up to your app.

## In Jest

Gloss, Lingui and its parser are ES modules, and Jest does not read those by itself. Let Babel do it. With the preset `jest-expo` it is this much in `package.json`:

```json
{
  "jest": {
    "preset": "jest-expo",
    "transform": { "\\.mjs$": "babel-jest" },
    "transformIgnorePatterns": [
      "node_modules/(?!(\\.pnpm|react-native|@react-native|expo|@expo|@formatjs|@lingui|@messageformat|@priemskiyyy)(/|$|-))"
    ],
    "setupFiles": ["<rootDir>/jest.setup.tsx"]
  }
}
```

`babel-jest` has to stand among your own `devDependencies`, in the version of your `jest`, or pnpm hides it. When you have a list of names already, add the last three to it.

- **One provider for all tests** saves you from wrapping each of them. Take [this file](https://github.com/priemskiyyy/gloss/blob/main/examples/expo/jest.setup.tsx) as `jest.setup.tsx`. Tests render as before, inside of the Gloss of your app.
- **A test that loads another language** needs `@babel/plugin-transform-dynamic-import` among the plugins of Babel, for the `import()`.

The [example](https://github.com/priemskiyyy/gloss/blob/main/examples/expo/package.json) has all of it, without `jest-expo`.
