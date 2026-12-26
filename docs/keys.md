---
title: "An app with keys"
description: "Use Gloss with the keys that you have, and take them out when you like."
---

# An app with keys

Your app has `t("Cart.title")` and a file that says what it means. Gloss can live with that, with one difference: the text stands next to its key, so the types can read it.

```ts
// src/gloss.ts
import { Gloss } from "@priemskiyyy/gloss";
import { i18next } from "@priemskiyyy/gloss-i18next";

export const gloss = new Gloss({
  source: "en",
  keys: true,
  adapter: i18next(),
  languages: { uk: () => import("src/languages/uk.json") },
});
```

```ts
import { gloss } from "src/gloss";

gloss.t("Cart.title", "Your cart");
gloss.t("Cart.greeting", "Hello {{name}}", { name: "Ada" });
```

Put `keys: true` into `gloss.config.ts` as well.

## The way there

`t("Cart.title")` alone does not compile, because nobody can see what it says. So the texts have to come out of your source file and into the calls, once:

1. Commit everything.
2. Write the text next to each key: `t("Cart.title", "Your cart")`. `gloss extract` lists every key that has none, with its line. It is work for a script or an agent, as the texts stand in your source file.
3. Write each `<Trans>` as a `t(…)`, as shown below. `gloss extract` lists them too.
4. Run `pnpm gloss extract`. The translations keep their keys. It makes every file flat and sorts it, so `{ "Cart": { "title": "…" } }` becomes `{ "Cart.title": "…" }`, and the difference is long that one time.
5. Take the file of the source language away. With `i18next()`, keep it when texts count, as [the forms of a plural](adapters.md#i18next) stand in it.

What stands in a file and in no code stays there, and `gloss extract` names it. `gloss extract --prune` takes it out.

## A `<Trans>`

react-i18next has a component for texts with tags. In Gloss a tag is a value like any other, so it stays a `t(…)`:

```tsx
import { useGloss } from "@priemskiyyy/gloss-react";

// before: <Trans i18nKey="Cart.terms" defaults="Read the <b>terms</b>" components={{ b: <strong /> }} />
export const Terms = () => {
  const { t } = useGloss();

  return (
    <p>
      {t("Read the <b>terms</b>", { b: (words) => <strong>{words}</strong> })}
    </p>
  );
};
```

With keys, the key stands in front of the text as always. The translations stay as they are, also when a tag is only a number: `<0>` is `{ 0: (words) => … }`.

## How it is written

A key has one text. When it has two in the code, `gloss extract` says where. There is no `t.as` here, because a key already says what is meant.

## Take the keys out

Most keys only repeat the text, and many texts have several. `gloss keyless` rewrites the code and takes every translation along:

1. Commit everything. `gloss check` should be fine.
2. Run `pnpm gloss keyless`.
3. Take `keys: true` out of `gloss.config.ts` and out of your Gloss.
4. Look at the difference, and run your tests and `gloss check`.

```ts
// before: t("Cart.title", "Your cart")
// after:  t("Your cart")
```

**When the same text was translated in two ways, it stays two texts.** "Open" as a button and "Open" as a state become `t.as("button", "Open")` and `t.as("state", "Open")`, named by the end of their keys. When all languages say the same, it is one text from now on.

It writes all files or none. When something in the code cannot be read, when the files are older than the code, or when a file has words that no key asks for, it says what to repair first and writes nothing.

Tests and stories are not touched, as `extract` does not read them. The compiler finds what is left there.
