import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@jest/globals";
import { gloss } from "src/gloss";

const read = (file: string) => readFileSync(path.join(__dirname, file), "utf8");

test.each(["pluralrules", "relativetimeformat", "listformat"])(
  "intl-%s knows every language of the app",
  (part) => {
    const code = read("polyfills.ts");

    for (const { id } of gloss.language.all) {
      expect(code).toContain(
        `import "@formatjs/intl-${part}/locale-data/${id}.js";`,
      );
    }
  },
);

test("the app looks at what the phone lacks before the polyfills fill it", () => {
  const code = read("../index.tsx");

  expect(code.indexOf("src/utils/lacking")).toBeLessThan(
    code.indexOf("src/polyfills"),
  );
});
