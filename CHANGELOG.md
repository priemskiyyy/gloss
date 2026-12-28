# Changelog

Every package has the same version. Seen on one iPhone and one Android phone. [What was checked](docs/verification.md).

## @priemskiyyy/gloss 0.1.1 - 2026-12-29

- A phone that cannot name a language shows its id, like "fr", and `onError` hears of it once, with the code `device-lacks`. Before, `name.own` and `name.local` threw while a list of languages was drawn, and one language without a name ended the app. Seen on a Samsung Galaxy A14 with Android 15.

## @priemskiyyy/gloss-i18next 0.1.1 - 2026-12-29

- No change of its own. It has the version of the others.

## @priemskiyyy/gloss-lingui 0.1.1 - 2026-12-29

- No change of its own. It has the version of the others.

## @priemskiyyy/gloss-cli 0.1.1 - 2026-12-29

- No change of its own. It has the version of the others.

## @priemskiyyy/gloss-react 0.1.1 - 2026-12-29

- No change of its own. It has the version of the others.

## @priemskiyyy/gloss 0.1.0 - 2026-12-28

- `Gloss`: a `t` that knows from the text itself which values and tags it needs, `format`, `language` with `set`, and `in` for one page of a server.
- A translation that is missing or broken never shows its code. The text of the code stands in, and `onError` hears of it once, with a `GlossError`.
- `format.relative` counts days as the calendar of the page does. A date that is none, or a time zone that nobody knows, is told and breaks nothing.
- `cookie()` keeps the choice where a server reads it too. `fetched()` brings a file that every browser asks for again after the network was away.
- `browser()`, `phone()` and `address()` say what somebody reads. `match` takes a header, and knows Chinese scripts and old names of languages.
- A text with a very long row of spaces in it takes no longer than any other.
- `pseudo` for longer words and for the other direction.
- `/testing`: `every`, `hardTexts`, and `testGlossAdapter` for an adapter of your own.
- `/mock`: `createMockFile` for a file that is slow or never comes, and `createMockAdapter`.
- A skill for coding agents: writing a text.

## @priemskiyyy/gloss-react 0.1.0 - 2026-12-28

- `GlossProvider`, `useGloss`, `useLanguage` and the type `T`. They work with React on a server and with the React Compiler.
- `createGlossReact` makes a provider and hooks for a library with words of its own, also with tags.

## @priemskiyyy/gloss-lingui 0.1.0 - 2026-12-28

- Texts as ICU writes them, over the core of Lingui 6.

## @priemskiyyy/gloss-i18next 0.1.0 - 2026-12-28

- Texts as i18next 27 writes them, with an instance of yours if you like.

## @priemskiyyy/gloss-cli 0.1.0 - 2026-12-28

- `gloss extract`, `check`, `add`, `translate`, `approve`, `stress` and `keyless`.
- `extract` never throws a translation away without a word, and asks before it lets many go. `--prune` takes out what no text needs any more.
- All files are written, or none.
- `check` tells a value in the code that an apostrophe switched off, and a tag that never ends. `extract` tells a `<Trans>` of react-i18next, which it does not read.
- `createModel` for a model that takes a text and gives a text.
