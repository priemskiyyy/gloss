# Gloss

**Translations for React, React Native and servers, without keys and without a build plugin.** You write the text where you use it. The types, the files for translators and the check in CI follow from it.

> It runs in Node, in Chrome, Firefox and WebKit, and in Hermes, the engine of React Native. It ran on an iPhone 12 Pro and a Samsung Galaxy A14. **Nobody has seen it in Safari itself.** [What was checked, and what was not](docs/verification.md).

```tsx
import { useGloss } from "@priemskiyyy/gloss-react";

type CartProps = { name: string; count: number };

export const Cart = ({ name, count }: CartProps) => {
  const { t } = useGloss();

  return (
    <section>
      <h1>{t("Hello {name}", { name })}</h1>
      <p>{t("{count, plural, one {# thing} other {# things}}", { count })}</p>
      <p>
        {t("Read the <link>terms</link>", {
          link: (words) => <a href="/terms">{words}</a>,
        })}
      </p>
    </section>
  );
};
```

Leave out `name`, and it does not compile: _This text needs {name}. Pass it with the values, after the text._ The compiler reads the text itself, so there is nothing to generate.

## Start

Once it is published:

```sh
pnpm add @priemskiyyy/gloss @priemskiyyy/gloss-react @priemskiyyy/gloss-lingui @lingui/core @lingui/message-utils
pnpm add -D @priemskiyyy/gloss-cli
```

One object holds the texts of the app. The language of your code needs no file:

```ts
// src/gloss.ts
import { browser, Gloss } from "@priemskiyyy/gloss";
import { lingui } from "@priemskiyyy/gloss-lingui";

export const gloss = new Gloss({
  source: "en",
  adapter: lingui(),
  // `gloss add uk` makes the file. Begin with `languages: {}`.
  languages: {
    uk: () => import("src/languages/uk.json"),
    de: () => import("src/languages/de.json"),
  },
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

Load the first language, then render. `start` never throws:

```tsx
// src/main.tsx
import { GlossProvider } from "@priemskiyyy/gloss-react";
import { createRoot } from "react-dom/client";
import { gloss } from "src/gloss";
import { LanguagePicker } from "src/LanguagePicker";

await gloss.start();

createRoot(document.body).render(
  <GlossProvider gloss={gloss}>
    <LanguagePicker />
  </GlossProvider>,
);
```

And let people choose. The words come first, and then everything changes at once:

```tsx
// src/LanguagePicker.tsx
import { useLanguage } from "@priemskiyyy/gloss-react";

export const LanguagePicker = () => {
  const { id, all, set } = useLanguage();

  return all.map((language) => (
    <button
      aria-pressed={language.id === id}
      key={language.id}
      onClick={() => set(language.id)}
      title={language.name.local}
    >
      {language.name.own}
    </button>
  ));
};
```

## The files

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

| Command            | What it does                                                                                                                        |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| `gloss extract`    | reads the code, and writes the texts into the files. A text that changed a little keeps its translation, and waits for a look       |
| `gloss check`      | tries every translation with many numbers and every choice, and tells what is missing, old, wrong or odd                            |
| `gloss add uk`     | begins a new language                                                                                                               |
| `gloss translate`  | asks [your model](docs/commands.md#gloss-translate) for what is missing, refuses what is wrong, and asks once more with the reasons |
| `gloss approve uk` | somebody looked, and it is fine                                                                                                     |
| `gloss stress`     | says every text with values that nobody expected, also after it was broken on purpose. Nobody may see code                          |
| `gloss keyless`    | takes the keys out of an old app, and the translations along                                                                        |

## What it takes care of

- **Nobody ever sees code or an empty place.** A translation that is missing, cut off or wrong is replaced by your text, and `onError` hears of it once.
- **Mistakes do not compile.** A forgotten value, a forgotten tag, a plural without `other`, a language that you do not have. [All of them, with their messages](packages/core/contracts.messages.txt).
- **A value is a text and never code.** `<b>` that somebody typed as a name stays `<b>`.
- **The last language somebody asked for wins**, also when an older file comes later. When somebody is offline, the old language stays and `set` says so.
- **One language for each request on a server.** Nothing global changes there.

## Packages

| Package                                                   | What it is                                                                                                    |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| [`@priemskiyyy/gloss`](packages/core)                     | The core. It depends on nothing. `/mock` and `/testing` are for your tests, `/tools` for whoever builds on it |
| [`@priemskiyyy/gloss-react`](packages/react)              | The provider and two hooks, for React and React Native                                                        |
| [`@priemskiyyy/gloss-lingui`](packages/adapters/lingui)   | Texts as ICU writes them, `{count, plural, one {# day} other {# days}}`, over [Lingui](https://lingui.dev)    |
| [`@priemskiyyy/gloss-i18next`](packages/adapters/i18next) | Texts as [i18next](https://www.i18next.com) writes them, `{{count}} days`                                     |
| [`@priemskiyyy/gloss-cli`](packages/cli)                  | The `gloss` command                                                                                           |

Coding agents find a skill in the core: [write a text](packages/core/skills/write-a-text/SKILL.md).

## Documentation

- [What Gloss is](docs/index.md) and [how to start](docs/getting-started.md)
- [Writing texts](docs/texts.md): values, plurals, choices, tags, meanings and notes
- [React](docs/react.md), [phones](docs/phones.md) and [servers](docs/servers.md)
- [Words inside of a library](docs/libraries.md)
- [Commands](docs/commands.md), with the files, CI and your model
- [An app with keys](docs/keys.md), and how to get rid of them
- [Adapters](docs/adapters.md), and how to write one
- [Testing](docs/testing.md)
- [Troubleshooting](docs/troubleshooting.md), with the known limits
- [What was checked](docs/verification.md), and the list for real phones

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md) says how the repository works.
