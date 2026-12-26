---
title: "Troubleshooting"
description: "What an error means, why a text stays in the wrong language, and the known limits."
---

# Troubleshooting

## Somebody sees the language of the code

`onError` knows why. Each problem comes once, with a `code`, a `language` and the `text`:

| Code               | What happened                                                         | What to do                                                                                                |
| ------------------ | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `text-missing`     | nobody translated it yet                                              | `gloss translate`, or a translator                                                                        |
| `text-broken`      | the translation cannot be shown                                       | `gloss check` says what is wrong with it                                                                  |
| `value-wrong`      | a value was not there, or was no text. Somebody went around the types | look at the call. The text is shown without the value                                                     |
| `load-failed`      | the file did not come, or holds no texts                              | `cause` has the reason. The next `set` [tries again](#a-language-does-not-come-after-the-network-is-back) |
| `storage-failed`   | the choice could not be read or kept, or a detector failed            | often a private window. The language works, and is not kept                                               |
| `device-lacks`     | a part of `Intl` is missing                                           | [what phones lack](phones.md#what-the-engine-lacks)                                                       |
| `one-language`     | somebody switched a page of a server                                  | switch the Gloss of the app                                                                               |
| `unknown-language` | this is no language, or none of yours                                 | write `pt-BR` with a hyphen, and add it to `languages`                                                    |

No message ever has a value in it, so it may go to your error reporting as it is.

## A language does not come after the network is back

Each `set` calls your function again. What an `import()` does then is up to the browser. Chrome 159 asks the network once more. **Chromium 153, Firefox and Safari remember that it failed until the page is loaded again,** and Gloss cannot change that.

What was shown stays, so nobody sees an empty page. If your app is used on trains, take `fetched`. Every browser asks for such a file again:

```ts
import { browser, fetched, Gloss } from "@priemskiyyy/gloss";
import { lingui } from "@priemskiyyy/gloss-lingui";

export const gloss = new Gloss({
  source: "en",
  adapter: lingui(),
  languages: {
    uk: fetched(new URL("./languages/uk.json", import.meta.url)),
    de: fetched(new URL("./languages/de.json", import.meta.url)),
  },
  storage: localStorage,
  detect: browser(),
});
```

Vite puts the files into the build and writes their address there. A server that is down often answers with JSON of its own, `{ "message": "…" }`. `fetched` looks at the status first, so that is never taken for a translation.

On a server and on a phone `import()` is right: the file is on the disk, or in the app.

## A text does not change with the language

- **`t` was called at the top of a file.** That line runs once. Call it in the component.
- **`gloss.t` was called in a component.** It says the right words, but nothing renders the component again. Take `t` from `useGloss`.
- **A memo does not name `t`.** `t` is another function in each language, so it belongs into the dependencies.

## `gloss extract` does not find a text

- The function has another name. It has to be `t`, `gloss.t` or `t.as`.
- The file is a test, a story, a fixture or a `.d.ts`, or it is in `node_modules` or behind a link.
- The text is put together. Then the command says where, and the compiler does too.

## `gloss extract` writes nothing

It says why, and each reason protects a file:

- `Nothing was written, or the translations of 40 of 90 texts would be lost`: is `code` in the config the right folder? When the texts are meant to go, `gloss extract --prune` lets them.
- `holds "Save" twice`: a merge kept both. Take one of them out.
- `Nobody reads pt_BR.json. Call it pt-BR.json.`: browsers and phones write it with a hyphen.
- A file does not parse: often the marks of a merge are still in it.

## The compiler complains

The error names what is wrong, at the end of its first line:

- `This text needs {name}`: pass it after the text.
- `This text has no value and no tag. Leave the values out`: also when it is `{}`.
- `Write the text itself here`: a variable was given. Nobody could translate it.
- `The hooks do not know your Gloss`: [`Register`](react.md) is missing, or its file is not part of the program.

`exactOptionalPropertyTypes` may be on or off. `strict` has to be on.

## Known limits

- **A text that is really called `Open [verb]`** shares its translation with `t.as("verb", "Open")`.
- **The types read up to about 400 values in one text.** Its length does not matter.
- **i18next** has [limits of its own](adapters.md#i18next).
- **A file or a storage that never answers** is waited for. What was shown stays, and `status` says `loading`. Only your app knows how long is too long.
- **Chinese** is matched by its script: a browser that asks for `zh-TW` gets `zh-Hant` before `zh-Hans`. Name your files that way.
