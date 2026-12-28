# The app for a real phone

It shows every kind of text in five languages, breaks one of them on purpose, and writes down what happens. It ran on an iPhone 12 Pro and a Samsung Galaxy A14: [what was seen there](../../docs/verification.md#the-list-for-real-phones). Metro bundles it and Hermes compiles it in `pnpm test:metro`, and its tests pass with React Native's renderer.

```sh
pnpm install
pnpm build
pnpm --filter example-expo ios
pnpm --filter example-expo android
```

Add `--device` for a phone on a cable. A simulator is good for a first look. For flight mode and for the times take a release build, because a debug build loads its code from your computer: `pnpm --filter example-expo ios --configuration Release`, or `pnpm --filter example-expo android --variant release`.

## What is where

| Tab        | Shows                                                                                                         |
| ---------- | ------------------------------------------------------------------------------------------------------------- |
| `Texts`    | A value, a plural with seven numbers, a link, a date, "yesterday", a price, a list, and a verb on a button    |
| `Long`     | The same with longer words, for a look at the layout                                                          |
| `Mirrored` | The same from right to left                                                                                   |
| `Language` | The languages, and whether the words are here. German needs the network. French is broken on purpose          |
| `Record`   | What the phone lacks, every switch and every error. `Measure` takes the time, `Share` sends all of it as text |

## What to tap

It takes about ten minutes. Set the phone to Ukrainian before you begin, or to English if you cannot, and remove an app of an earlier try.

1. **The first start.** Open the app. The words are Ukrainian at once or after a blink. _Wrong: English stays, or a red screen._
2. **`Record`.** The first line says what the phone lacks. We expect `PluralRules`, `RelativeTimeFormat`, `ListFormat`, `DisplayNames` and `Locale`. The second line says `started in "uk"`.
3. **`Texts`.** The name stands there as `<b>Ada</b> {name}`, letter by letter. Then the apples: `0 яблук`, `1 яблуко`, `2 яблука`, `5 яблук`, `11 яблук`, `21 яблуко`, `1,5 яблука`. The date is Ukrainian, and the order was `вчора` or `учора`.
4. **Tap the underlined `умови`** and the button `Відчинити`. `Record` has a line for each.
5. **`Language`, then `العربية`.** Everything changes in one moment, and never half of it. The page begins on the right now. In `Texts`, two apples have a word without a number: `تفاحتان`.
6. **`Language`, then `français`.** `Texts` has English where French is broken: `Hello <b>Ada</b> {name}`, the apples and `Read the terms`. **Nowhere is there a brace, except in the name, and no line is empty.** `Record` has one line for each broken text and not one for every look at it.
7. **Flight mode.** Switch it on, and tap `Deutsch`. For a moment the last line says that it waits. Then the words did not come, everything stays French and English, and nothing crashed.
8. **Switch flight mode off, and tap `Deutsch` again.** Now it is German.
9. **Tap `Українська` and `العربية` quickly after each other.** The last one wins, always.
10. **A restart.** Choose `Українська`, close the app for good, and open it. It begins in Ukrainian. Then do the same with the phone set to another language: it is still Ukrainian, because somebody chose it.
11. **`Long` and `Mirrored`.** Nothing is cut off, and `Mirrored` begins on the right.
12. **`Record`, then `Measure`.** Wait for the line about 4,000 texts.
13. **`Share`.** Send yourself the text, and keep it with the name of the phone, the version of the system and the date.

What was seen belongs into [What was checked](../../docs/verification.md#the-list-for-real-phones), also when all was as expected.
