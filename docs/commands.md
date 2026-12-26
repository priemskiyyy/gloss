---
title: "Commands"
description: "Extract, check, add, translate, approve and stress, with the files and the config."
---

# Commands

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

| Option     | What it is                                                                         |
| ---------- | ---------------------------------------------------------------------------------- |
| `code`     | the folder with your code. Tests, stories, fixtures and `.d.ts` files are left out |
| `catalogs` | the folder with a file for each language                                           |
| `source`   | the language of the texts in the code                                              |
| `adapter`  | the same one as in the app, so the command reads a text exactly as the app does    |
| `keys`     | whether your texts [have keys](keys.md)                                            |
| `model`    | who [translates](#gloss-translate)                                                 |
| `batch`    | how many texts the model gets at once, 100 unless you say so                       |

Node reads the config, so import your own files with their ending. Every command takes `--config` for another file, and `--json` for a report that a program can read. In a repository with several apps, each app has its own config and its own folder for the files. The exit code is 0 when all is well, 1 when there is something to do, and 2 when the command could not do it.

## `gloss extract`

Reads every `t(…)` and `t.as(…)` in the code, and brings the files up to date. It finds a function by its name, so call it `t`. `const { t: say } = useGloss()` is not found. A folder or a file behind a link is not read.

**A text that changed a little keeps its translation.** You repair a typing mistake, and 20 languages keep their words. The command says so, and the translations wait until somebody looked at them:

```text
"Pay {sum} now" is now "Pay {sum}", and its translations wait for a look
```

The wait ends when somebody changes the words in the file, or [approves](#gloss-approve) them.

**It throws no work of a translator away without a word:**

- A text that is gone from the code takes its translations along, and the command names them. When more than half of your texts are gone, the folder in the config is often the wrong one. So it writes nothing, and asks.
- Words that belong to no text at all, such as those from before Gloss or from another branch, stay in the file, and the command names them.
- `gloss extract --prune` lets both go.

A second `extract` changes no byte, so it fits into a hook of git. It writes all files or none. When a file does not parse or has a text twice, for example after a merge, it says so and writes nothing.

## `gloss check`

Tries every text: with 0, 1, 2, 3, 5, 11, 21, 22, 100, 1.5 and more where a language needs it, and with every arm of a `select`. Then it looks at what somebody would read. So it finds what no comparison of braces can find:

| It says                                 | Because                                                                            |
| --------------------------------------- | ---------------------------------------------------------------------------------- |
| `is not translated`                     | nobody filled it in yet                                                            |
| `lost {sum}`, `lost {sum} with other`   | the value does not appear, or not in one arm or with one number                    |
| `shows a brace`                         | an apostrophe switched the value off, as in `Це '{name}'`, or a brace is left over |
| `does not know {імʼя}`                  | somebody translated the name of a value or of a tag                                |
| `the code knows no "адмін" for {role}`  | somebody translated the name of an arm                                             |
| `it shows a sign of HTML: &nbsp;`       | a program or a model wrote HTML into it                                            |
| `has no words for "few"`                | i18next has an entry for each form                                                 |
| `says 1 and 21 in the same words`       | Ukrainian says `one` for 21 as well, so `one {a day ago}` is wrong there           |
| `waits for somebody to look`            | your text changed, or a model wrote the translation                                |
| `the code changed. Run "gloss extract"` | the files are older than the code                                                  |

What is only **odd** begins with `odd:` and does not fail, because it may be right:

| It says                                         | It is right when                       |
| ----------------------------------------------- | -------------------------------------- |
| `is still the text itself`, from three words on | it is a name or an address             |
| `{count} has no form "many"`                    | the words are the same with any number |
| `says every {count} with the same form`         | the language does, as Japanese         |
| `says the same for every {sex}`                 | the language does, as Finnish          |
| `shows {sum} without its format`                | the format was not needed              |
| `has a "$" or a "%" in front of a value`        | it is about money                      |

It ends with "Nothing is wrong, and 2 things look odd." when only such things are left.

`gloss check uk de` looks at two languages only.

## `gloss add`

`gloss add uk` begins a new language, with an empty place for each text. Add it to the `languages` of your Gloss. It is called as browsers call it, `pt-BR` and not `pt_BR`.

## `gloss translate`

Asks a model of yours for what is missing. Nothing is sent anywhere unless you write that line:

```ts
// gloss.config.with-model.ts
import { config, createModel } from "@priemskiyyy/gloss-cli";
import { lingui } from "@priemskiyyy/gloss-lingui";

export default config({
  code: "src",
  catalogs: "src/languages",
  source: "en",
  adapter: () => lingui(),
  model: createModel(async (prompt) => {
    const response = await fetch("https://your-model.example/ask", {
      method: "POST",
      body: prompt,
      signal: AbortSignal.timeout(120_000),
    });

    return response.text();
  }),
});
```

Gloss waits for as long as your function does, so give it a limit as above. `createModel` writes the question and reads the answer. The question has the rules of the syntax, the forms of the language with a number for each, your notes, and the files that show the text.

- **Every answer is said aloud before it is kept,** as `check` does it. What is wrong is refused, and asked for once more with the reasons.
- **What was accepted is saved after every piece,** into the files as they are at that moment. When the network ends in the middle, the next run goes on from there. What somebody wrote in the meantime stays.
- **An answer that was cut off is not lost.** The texts that are whole are kept, and the others are asked for once more.
- **It waits for a look.** `gloss approve` ends that, or a change by hand.

For a service with an API of its own, write the function yourself. It gets the languages, the syntax and the texts, and gives back the words by their ids:

```ts
import type { Model } from "@priemskiyyy/gloss-cli";

declare const translateText: (text: string, to: string) => Promise<string>;

export const model: Model = async ({ to, texts }) =>
  Object.fromEntries(
    await Promise.all(
      texts.map(async ({ id, text }) => [id, await translateText(text, to)]),
    ),
  );
```

## `gloss approve`

`gloss approve uk` says that somebody looked at everything that waits. `gloss approve uk "Pay {sum}"` is about one text.

## `gloss stress`

Tries to make your app show code. It says every text in every language with values that nobody expected: names with braces and tags in them, an empty one, 1,200 letters, `constructor`, dates in the year 9999, numbers like `1e21`. Then it breaks every translation at random, as people, programs and models do, and says all of them again.

```text
$ gloss stress
312 texts, said 12,480 times in 0.4 s, with the seed "gloss".
481 times the words were too broken, and the source stood in.
Nobody saw code or an empty place.
```

`--times 100` does more rounds, and `--seed anything` other ones. The same seed brings the same stress, so what it finds can be found again. It fails only when Gloss, the adapter or a text in your code is wrong. A translation that is broken is the business of `check`.

## `gloss keyless`

Takes the keys out of an old app. [An app with keys](keys.md) tells how.

## The files

One file for each language, called as the language and `.json`, from your text to the translation, sorted, with one text on each line. No other `.json` belongs into that folder. `gloss.lock.json` belongs to the command: which files show a text, its note, and what waits. It has no line numbers, so two branches rarely fight over it. Commit all of them.
