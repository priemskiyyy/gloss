---
title: "In a library"
description: "Words inside of a package that other people install: its own files, the language of the app, and nothing global."
---

# In a library

A button that comes with a package has words too. The words belong to the package, and the app decides about the language. The core and an adapter are all you need for it.

## Its own words

The files come along with the package, so they are plain imports and not functions:

```ts
// src/openWords.ts
import { Gloss } from "@priemskiyyy/gloss";
import { lingui } from "@priemskiyyy/gloss-lingui";
import de from "src/languages/de.json";
import uk from "src/languages/uk.json";

export const openWords = (language: string) => {
  const gloss = new Gloss({
    source: "en",
    adapter: lingui(),
    languages: { de, uk },
  });

  // Nothing has to be loaded, so the words are there when this line is done. It never rejects.
  gloss.language.set(gloss.match(language));

  return gloss.words();
};
```

- **`match` always gives a language of yours.** An app in `de-AT` gets German, and an app in Japanese gets the words in your code.
- **Each call opens its own Gloss.** Two parts of a page may speak two languages, and a server can answer many people at once.
- **There is no `storage`.** What somebody chose is the business of the app.

## A component

It takes the language as a prop:

```tsx
// src/CartButton.tsx
import { useMemo } from "react";
import { openWords } from "src/openWords";

export const CartButton = ({ language }: { language: string }) => {
  const { t } = useMemo(() => openWords(language), [language]);

  return <button type="button">{t("Your cart")}</button>;
};
```

An app with Gloss hands over `useLanguage().id`. An app without it hands over whatever it has, such as `navigator.language`:

```tsx
import { render, screen } from "@testing-library/react";
import { CartButton } from "src/CartButton";
import { expect, test } from "vitest";

test("the button speaks the language of the app", () => {
  const { rerender } = render(<CartButton language="uk-UA" />);

  screen.getByRole("button", { name: "Ваш кошик" });

  rerender(<CartButton language="de" />);
  screen.getByRole("button", { name: "Dein Warenkorb" });

  rerender(<CartButton language="ja" />);
  expect(screen.getByRole("button").textContent).toBe("Your cart");
});
```

## Hooks of its own

A library with many components, or with a link inside of a text, wants hooks. `useGloss` of the app is no help, because it reads the words of the app. `createGlossReact` makes a provider and hooks that belong together, and to nobody else:

```tsx
// src/hooks.ts
import { Gloss } from "@priemskiyyy/gloss";
import { lingui } from "@priemskiyyy/gloss-lingui";
import { createGlossReact } from "@priemskiyyy/gloss-react";
import de from "src/languages/de.json";
import uk from "src/languages/uk.json";

export const openGloss = (language: string) => {
  const gloss = new Gloss({
    source: "en",
    adapter: lingui(),
    languages: { de, uk },
  });

  gloss.language.set(gloss.match(language));

  return gloss;
};

export const { GlossProvider, useGloss, useLanguage } =
  createGlossReact<ReturnType<typeof openGloss>>();
```

They work as [the ones of an app](./react.md), know the languages and the texts of this library, and need no `Register`. A tag becomes an element:

```tsx
// src/Cart.tsx
import { type ReactNode, useMemo } from "react";
import { GlossProvider, openGloss, useGloss } from "src/hooks";

const Terms = () => {
  const { t } = useGloss();

  return (
    <p>
      {t("Read the <link>terms</link>", {
        link: (words) => <a href="/terms">{words}</a>,
      })}
    </p>
  );
};

type CartProps = { language: string; children: ReactNode };

export const Cart = ({ language, children }: CartProps) => {
  const gloss = useMemo(() => openGloss(language), [language]);

  return (
    <GlossProvider gloss={gloss}>
      {children}
      <Terms />
    </GlossProvider>
  );
};
```

What the app puts into `children` still speaks the words of the app. The two never meet, also when both show the same text.

## What a library leaves alone

- **`Register`.** It belongs to the app, and there is only one. A package that writes into it takes the types of the app away.
- **`GlossProvider` and `useGloss` of `gloss-react`.** They are for the app. An app that puts its own components into yours would read your words in there.

The [commands](./commands.md) work in a library as they do in an app. Put `gloss check` into its CI, and nobody gets a release with a broken plural.
