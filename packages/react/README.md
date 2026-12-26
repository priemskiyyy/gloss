# @priemskiyyy/gloss-react

The provider and the two hooks of [Gloss](https://github.com/priemskiyyy/gloss#readme), for React on the web and React Native.

> Not published yet, and not seen on a real phone. [What was checked](https://github.com/priemskiyyy/gloss/blob/main/docs/verification.md).

```tsx
import { Gloss } from "@priemskiyyy/gloss";
import { lingui } from "@priemskiyyy/gloss-lingui";
import { GlossProvider, useGloss, useLanguage } from "@priemskiyyy/gloss-react";

const gloss = new Gloss({
  source: "en",
  adapter: lingui(),
  languages: { uk: () => import("src/languages/uk.json") },
});

declare module "@priemskiyyy/gloss-react" {
  interface Register {
    gloss: typeof gloss;
  }
}

const Greeting = ({ name }: { name: string }) => {
  const { t } = useGloss();
  const { all, set } = useLanguage();

  return (
    <header>
      <h1>
        {t("Hello <b>{name}</b>", { name, b: (words) => <b>{words}</b> })}
      </h1>
      {all.map(({ id, name: { own } }) => (
        <button key={id} onClick={() => set(id)}>
          {own}
        </button>
      ))}
    </header>
  );
};

export const App = () => (
  <GlossProvider gloss={gloss}>
    <Greeting name="Ada" />
  </GlossProvider>
);
```

- `useGloss()` gives `t` and `format`. A component renders once for a switch, when the words are there. `t` is another function in each language, so a memo and the React Compiler remember a text exactly as long as it is right.
- `useLanguage()` gives the language with its names, the others, the `status` and `set`. Only this one hears that a file is on its way.
- `createGlossReact()` makes a provider and hooks for [a library](https://github.com/priemskiyyy/gloss/blob/main/docs/libraries.md) with words of its own.
- `T` is the type of `t`, for a function that takes it.
- On a server, hand over one page: `<GlossProvider gloss={await gloss.in("uk")}>`.

[React](https://github.com/priemskiyyy/gloss/blob/main/docs/react.md), [phones](https://github.com/priemskiyyy/gloss/blob/main/docs/phones.md) and [servers](https://github.com/priemskiyyy/gloss/blob/main/docs/servers.md) in the documentation.
