# Contributing

Use Node 22.18, 24.11 or 26 and the pnpm version in `package.json`. Run `pnpm install --frozen-lockfile` and `pnpm exec playwright install chromium`, then `pnpm check` before you submit a change, and read its output.

## Layout

| Folder                     | Holds                                                                                                |
| -------------------------- | ---------------------------------------------------------------------------------------------------- |
| `packages/core/src/types`  | public types, one per file. What nobody outside may see is in `internal/`, also the parsers of texts |
| `packages/core/src/utils`  | public functions, one per file, and their tests beside them                                          |
| `packages/core/src/laws`   | what always has to be true, tried at random and against a simpler model                              |
| `packages/*/src/contracts` | what must not compile, by topic                                                                      |
| `packages/adapters`        | Lingui and i18next                                                                                   |
| `packages/cli`             | the command. Each one is a file in `utils`, and the parts are in `utils/internal`                    |
| `examples/expo`            | the app for a real phone                                                                             |
| `tests`                    | the page for browsers, and the program for Hermes                                                    |
| `scripts`                  | the checks of the repository                                                                         |
| `tools/typescript-7`       | the second compiler                                                                                  |

Imports inside a package start with `src/`. Package roots list their exports one by one, and no other file re-exports anything. The core imports nothing, and touches neither `window` nor `document`.

## The checks

`pnpm check` runs all of the first table. Each one also runs alone, after `pnpm build`: the packages read the types of each other from there.

| Command                | Fails when                                                                                                            |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `pnpm lint:typescript` | something does not compile, on TypeScript 6 or 7                                                                      |
| `pnpm lint:eslint`     | the style is broken. Every message names the alternative                                                              |
| `pnpm test:lint`       | a lint rule that was chosen here stopped working, or has no probe that it must refuse                                 |
| `pnpm lint:words`      | an em dash, an emoji or a generated-by line got in                                                                    |
| `pnpm lint:prettier`   | a file is not formatted. `pnpm format` does it                                                                        |
| `pnpm test:contracts`  | a mistake compiles, is refused for another reason, or gets another message than the one on record                     |
| `pnpm test:any`        | a name, a written type or the answer of a function is `any`, also if nobody wrote it there                            |
| `pnpm test:coverage`   | a test fails, or a line or a branch has none                                                                          |
| `pnpm test:mutation`   | no test fails twice with a bug of `scripts/mutants.mjs`, and is green without it. It takes the longest                |
| `pnpm verify:snippets` | an example of a README, a page or the skill does not compile, or a test among them fails                              |
| `pnpm test:package`    | a package cannot be built, packed, installed and used, shows an `any`, or grew too large                              |
| `pnpm test:browser`    | a page of a server does not wake up as it was, renders too often, or forgets the choice, in Chromium                  |
| `pnpm test:native`     | the app for phones does not render with React Native's renderer                                                       |
| `pnpm test:metro`      | Metro does not find a file for a phone, or Hermes does not compile it                                                 |
| `pnpm verify:release`  | the versions, the ranges between the packages and the changelog do not fit together. See [RELEASING.md](RELEASING.md) |
| `pnpm build:docs`      | a link or a heading behind it is dead, on a page or in a README                                                       |

These need more than this repository, or more time:

| Command                            | What it needs                                                                                                                                               |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm test:firefox`, `test:webkit` | the browser, from `pnpm exec playwright install`. The CI has both                                                                                           |
| `pnpm test:deep`                   | three minutes, for a hundred thousand random cases instead of two thousand                                                                                  |
| `HERMES=<file> pnpm test:hermes`   | Hermes for your computer. Build the tag that React Native names in `sdks/.hermesv1version`, with `cmake -DHERMES_ENABLE_INTL=ON -DCMAKE_BUILD_TYPE=Release` |

## Code

ESLint enforces every rule that it can check, and `pnpm test:lint` proves each one that was chosen here. Change a rule and its probe together. What it cannot check:

- One line of comment, and only for what is not obvious. A public export has one or two sentences that explain the contract, and an `@example`.
- What can happen on a normal day is an answer with a `status`. What wants a person is a `GlossError` with a `code`. No message has a value in it.
- **A text never throws and never shows code.** Whatever you add to `t`, `packages/adapters/*/src/laws` has to know it.
- **Open an issue before you change a public name or type.**

## Tests

Tests need no network. Write the test for a rule first, and watch it fail once. Then plant the bug it is for in `scripts/mutants.mjs`. A check that was never seen failing proves nothing.

A contract is a `@ts-expect-error` with a reason, on the line above the mistake. After a change, run `pnpm test:contracts --update` and **read** the difference in `contracts.messages.txt`. It is what somebody will read in the editor.

## Words

Short sentences, plain words. No em dashes, no emojis, no generated-by lines, in code, documentation and commit messages. Say plainly what was not verified, above all on a real phone.
