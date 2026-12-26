---
title: "Testing"
description: "Nothing to mock, a page for each language, longer words, slow files and values that nobody expected."
---

# Testing

**There is nothing to mock.** The language of your code needs no file, so a test renders the real `gloss`, and looks for the words that people see.

These tests need `jsdom` and `@testing-library/react`, and this line in `vitest.config.ts`: `test: { environment: "jsdom" }`. Without it there is no `localStorage`, and the file of your Gloss fails where it says so. [Jest on a phone](phones.md#in-jest) needs a little more.

```tsx
// src/Cart.test.tsx
import { GlossProvider } from "@priemskiyyy/gloss-react";
import { render, screen } from "@testing-library/react";
import { Cart } from "src/Cart";
import { gloss } from "src/gloss";
import { expect, test } from "vitest";

test("an empty cart says so", () => {
  render(
    <GlossProvider gloss={gloss}>
      <Cart count={0} />
    </GlossProvider>,
  );

  expect(screen.getByText("Nothing here yet")).toBeDefined();
});
```

```tsx
// src/Cart.tsx
import { useGloss } from "@priemskiyyy/gloss-react";

export const Cart = ({ count }: { count: number }) => {
  const { t } = useGloss();

  return (
    <p>
      {t(
        "{count, plural, =0 {Nothing here yet} one {# thing} other {# things}}",
        {
          count,
        },
      )}
    </p>
  );
};
```

```ts
// src/gloss.ts
import { Gloss, type GlossOptions } from "@priemskiyyy/gloss";
import { lingui } from "@priemskiyyy/gloss-lingui";

export const createGloss = (pseudo?: "long" | "mirrored") =>
  new Gloss({
    source: "en",
    adapter: lingui(),
    languages: { uk: () => import("src/languages/uk.json") },
    ...(pseudo === undefined ? {} : { pseudo }),
  });

export const gloss = createGloss();

declare module "@priemskiyyy/gloss-react" {
  interface Register {
    gloss: typeof gloss;
  }
}
```

## In every language

`every` gives a page for each language, the source first:

```tsx
import { GlossProvider } from "@priemskiyyy/gloss-react";
import { every } from "@priemskiyyy/gloss/testing";
import { render } from "@testing-library/react";
import { Cart } from "src/Cart";
import { gloss } from "src/gloss";
import { expect, test } from "vitest";

for (const page of await every(gloss)) {
  test(`the cart in ${page.language.id}`, () => {
    const { container } = render(
      <GlossProvider gloss={page}>
        <Cart count={5} />
      </GlossProvider>,
    );

    expect(container.textContent).toContain("5");
  });
}
```

Whether the translations themselves are right is the work of [`gloss check`](commands.md#gloss-check). It needs no test of yours.

## Longer words, and the other direction

`pseudo` makes a language out of the words that are shown, for your eyes and for screenshots:

```ts
import { createGloss } from "src/gloss";

createGloss("long").t("Hello {name}", { name: "Ada" });
// [Ĥéļļö Ada~~~~]

createGloss("mirrored").language.direction;
// rtl
```

- `long` makes everything two fifths longer, as German does. A missing bracket was cut off. A word without accents was never given to `t`.
- `mirrored` runs from right to left, as Arabic does.

Both leave values and tags alone.

## A slow file, or none

On your machine a file is there at once, and nobody ever sees the spinner. `createMockFile` comes when the test says so:

```ts
import { Gloss } from "@priemskiyyy/gloss";
import { lingui } from "@priemskiyyy/gloss-lingui";
import { createMockFile } from "@priemskiyyy/gloss/mock";
import { expect, test } from "vitest";

test("somebody is offline, and tries again", async () => {
  const uk = createMockFile({ "Your cart": "Ваш кошик" });

  const gloss = new Gloss({
    source: "en",
    adapter: lingui(),
    languages: { uk: uk.load },
  });

  const first = gloss.language.set("uk");

  expect(gloss.language.status.state).toBe("loading");
  await uk.fail();
  expect((await first).status).toBe("failed");
  expect(gloss.t("Your cart")).toBe("Your cart");

  const second = gloss.language.set("uk");

  await uk.arrive();
  expect((await second).status).toBe("done");
  expect(gloss.t("Your cart")).toBe("Ваш кошик");
  expect(uk.asked).toBe(2);
});
```

## Values that nobody expected

`hardTexts` is what people really type into a field: `O'Brien`, `<b>`, `{name}`, nothing at all, 1,200 letters, Hebrew, a family of four that is one sign:

```ts
import { hardTexts } from "@priemskiyyy/gloss/testing";
import { gloss } from "src/gloss";
import { expect, test } from "vitest";

test.each(hardTexts)("greets %j", (name) => {
  expect(gloss.t("Hello {name}", { name })).toBe(`Hello ${name}`);
});
```

[`gloss stress`](commands.md#gloss-stress) says all texts of your app with them, and needs no test either.

## For whoever builds on Gloss

`createMockAdapter` from `/mock` is an adapter without Lingui and i18next. It knows `{name}` and no plurals, tells what it was `asked` for, and breaks a translation when you say so:

```ts
import { Gloss } from "@priemskiyyy/gloss";
import { createMockAdapter } from "@priemskiyyy/gloss/mock";
import { expect, test } from "vitest";

test("a broken translation is told once", async () => {
  const mock = createMockAdapter();
  const codes: string[] = [];

  const gloss = new Gloss({
    source: "en",
    adapter: mock.adapter,
    languages: { uk: { "Hello {name}": "Привіт, {name}" } },
    onError: ({ code }) => codes.push(code),
  });

  const { t } = await gloss.in("uk");

  expect(t("Hello {name}", { name: "Ada" })).toBe("Привіт, Ada");

  mock.break("Hello {name}");

  expect(t("Hello {name}", { name: "Ada" })).toBe("Hello Ada");
  expect(t("Hello {name}", { name: "Ben" })).toBe("Hello Ben");
  expect(codes).toEqual(["text-broken"]);
});
```

`testGlossAdapter` from `/testing` tests [an adapter of your own](adapters.md#one-of-your-own). `/tools` has what the command itself is built on: `createSayer` says any text as an app would, `createExaminer` says what is wrong with a translation, and `createRandom` is chance that can be repeated.
