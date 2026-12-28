---
title: "What was checked"
description: "What each check of Gloss proves, what it does not, and the list for real phones."
---

# What was checked

Gloss runs over the real Lingui and the real i18next in all its tests. It ran in Chrome, Firefox and WebKit, the engine of Safari, and in Hermes, the engine of React Native, all of them on a computer with Linux. Its example app also ran on [an iPhone and an Android phone](#the-list-for-real-phones). **Nobody has used Gloss in Safari itself, or in an app that people use.** No real model has translated anything with `gloss translate`: the tests answer in its place.

## What each check proves

| Check                                    | Command                | Proves                                                                                                                                                              | Does not prove                                                                                                                                                |
| ---------------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Types                                    | `pnpm test:contracts`  | On TypeScript 6 and 7, everything that should compile does, and each mistake is refused with the sentence on record                                                 | Older versions of TypeScript                                                                                                                                  |
| Unit tests                               | `pnpm test:unit`       | Every line and every branch, over the real Lingui and i18next. The commands run as real processes in real folders                                                   | What nobody thought of                                                                                                                                        |
| Nobody sees code                         | `pnpm test:unit`       | Translations broken at random, and one cut off at each of its letters, never show code or an empty place. `pnpm test:deep` tries many more                          | Every possible text                                                                                                                                           |
| A model of switching                     | `pnpm test:unit`       | In random orders of taps, slow files and failures, Gloss says what a much simpler program says that was written only for this                                       | An order that it did not try                                                                                                                                  |
| The suite for adapters                   | `pnpm test:unit`       | Both adapters keep the same rules                                                                                                                                   | Another adapter. Run the suite on yours                                                                                                                       |
| Browsers                                 | `pnpm test:browser`    | A page of a server wakes up without a mismatch, a switch renders once, the choice is there after a reload, also with the React Compiler                             | Firefox and WebKit. The same nine cases ran there once by hand, in Firefox 153 and WebKitGTK 2.52. `pnpm test:firefox` and `pnpm test:webkit` wait for the CI |
| React Native's renderer                  | `pnpm test:native`     | The app for phones shows its texts, switches, and survives a broken language                                                                                        | A phone. The renderer runs in Node                                                                                                                            |
| Metro                                    | `pnpm test:metro`      | Metro finds every file for a phone, and Hermes compiles them, for iOS and Android                                                                                   | That the app starts                                                                                                                                           |
| Hermes itself                            | `pnpm test:hermes`     | The engine of React Native 0.88, built for Linux, says the same as Node with the polyfills, also with 300 broken translations. Without them, `new Gloss` names them | The `Intl` of a phone. This build has none, so FormatJS stands in                                                                                             |
| Mistakes on purpose                      | `pnpm test:mutation`   | Each planted mistake makes a test fail                                                                                                                              | A mistake that nobody planted                                                                                                                                 |
| The packages, installed from their files | `pnpm test:package`    | They install, compile on TypeScript 6 and 7, run in Node, render on a server, and stay small                                                                        | A phone                                                                                                                                                       |
| The documentation                        | `pnpm verify:snippets` | Every sample compiles, and those that are tests pass                                                                                                                | That it is well written                                                                                                                                       |

`pnpm check` runs all of them but `test:deep`, which takes some minutes, and `test:hermes`, which needs an engine that you have to build. npm has only an old one for a computer.

## The list for real phones

[An app for this](https://github.com/priemskiyyy/gloss/tree/main/examples/expo) has every kind of text and writes down what happens. [What to tap](https://github.com/priemskiyyy/gloss/blob/main/examples/expo/README.md#what-to-tap) says each step, and what is right. Go through it before a release, once on an iPhone and once on an Android phone:

| What                 | Look for                                                                                     | iPhone 12 Pro, iOS 18.3 | Galaxy A14, Android 15 |
| -------------------- | -------------------------------------------------------------------------------------------- | ----------------------- | ---------------------- |
| Plurals              | `1 яблуко`, `2 яблука`, `5 яблук`, `21 яблуко`                                               | yes                     | yes                    |
| A switch             | All words change in one moment                                                               | yes                     | yes                    |
| Two quick taps       | The last one wins                                                                            | yes                     | yes                    |
| From right to left   | Arabic begins on the right without a restart                                                 | yes                     | yes                    |
| A broken language    | English instead of French, and no brace anywhere but in the name                             | yes                     | yes                    |
| Flight mode          | The language stays, and the next try works                                                   | not tried               | yes                    |
| A restart            | It begins in the language that was chosen                                                    | yes                     | yes                    |
| 4,000 texts          | To switch, to say all, and to say them again                                                 | 14 ms, 141 ms, 55 ms    | 18 ms, 682 ms, 362 ms  |
| What the phone lacks | The app names `PluralRules`, `RelativeTimeFormat`, `ListFormat`, `DisplayNames` and `Locale` | yes                     | yes                    |

Seen on 28 December 2026, in release builds with the polyfills. One thing went wrong: a language that the polyfills cannot name crashed the page with the choices. [The changelog](https://github.com/priemskiyyy/gloss/blob/main/CHANGELOG.md) has the fix, and the Galaxy shows the page with it.

In an Arabic sentence a value with Latin letters, such as a list of names, takes the direction of its letters. Gloss does not isolate it.

The same with `hermes-intl` instead of the polyfills, in a development build, is open too.
