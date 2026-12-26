# @priemskiyyy/gloss-cli

The `gloss` command, for the texts of an app with [Gloss](https://github.com/priemskiyyy/gloss#readme).

> Not published yet. [What was checked](https://github.com/priemskiyyy/gloss/blob/main/docs/verification.md).

```sh
npm install --save-dev @priemskiyyy/gloss-cli
```

Install it first. Without it, `npx gloss` finds a package of somebody else on npm.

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

| Command            | What it does                                                                                             |
| ------------------ | -------------------------------------------------------------------------------------------------------- |
| `gloss extract`    | reads the texts out of the code, and keeps the translation of a text that changed a little               |
| `gloss check`      | tries every translation with many numbers and every choice, and tells what is missing, old, wrong or odd |
| `gloss add uk`     | begins a new language                                                                                    |
| `gloss translate`  | asks your model for what is missing, and refuses what is wrong                                           |
| `gloss approve uk` | somebody looked, and it is fine                                                                          |
| `gloss stress`     | says every text with values that nobody expected, also after it was broken on purpose                    |
| `gloss keyless`    | takes the keys out of the code, and the translations along                                               |

`gloss translate` needs a line more, [with your model in it](https://github.com/priemskiyyy/gloss/blob/main/docs/commands.md#gloss-translate). Nothing is sent anywhere without it.

It exits with 0 when all is well, with 1 when there is something to do, and with 2 when it could not do it. `--json` prints a report for a program.

It needs Node 22.18 or newer, which reads the config as it is. TypeScript comes along, because the one of your app may have no API any more. [Commands](https://github.com/priemskiyyy/gloss/blob/main/docs/commands.md) has the details.
