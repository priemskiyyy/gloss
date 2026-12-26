import { statSync } from "node:fs";
import path from "node:path";
import { i18next } from "@priemskiyyy/gloss-i18next";
import { createProject } from "src/utils/createProject.fixture";
import { describe, expect, test } from "vitest";

const DONE =
  'Now take "keys: true" out of gloss.config.ts and out of your Gloss.';

describe("the code", () => {
  test("loses its keys, and nothing else changes", async () => {
    const { folder, run, code, read } = createProject({ keys: true });
    const readNumber = () => statSync(path.join(folder, "src/quiet.ts")).ino;

    code("quiet.ts", "export const one = 1;");

    const quiet = readNumber();

    code(
      "a.tsx",
      `// Translators: a title
t('Cart.title', 'Cart');
gloss.t(
  "Hi",
  // it is polite
  "Hello <b>{name}</b>",
  { name: t("Cart.owner", \`Owner\`), b: (words) => <b>{words}</b> },
);`,
    );
    await run("add", "uk");

    expect(await run("keyless")).toEqual({
      code: 0,
      lines: ["3 calls, 3 keys, 3 texts left", DONE],
    });
    expect(read("src/a.tsx")).toBe(`// Translators: a title
t('Cart');
gloss.t(
  // it is polite
  "Hello <b>{name}</b>",
  { name: t(\`Owner\`), b: (words) => <b>{words}</b> },
);`);
    // A file without keys is not written again, or it would have another inode.
    expect(readNumber()).toBe(quiet);
  });

  test("stays as it is when a text has to be repaired first", async () => {
    const { run, code, read } = createProject({ keys: true });
    const words = 't("a", "One"); t("a", "Two"); t(key, "Three");';

    code("a.ts", words);
    await run("add", "uk");

    expect(await run("keyless")).toEqual({
      code: 2,
      lines: [
        "Repair these first. Nothing was written.",
        "",
        'a.ts:1: "a" has another text at a.ts:1',
        "a.ts:1 is put together while the app runs, so nobody can translate it",
      ],
    });
    expect(read("src/a.ts")).toBe(words);
  });

  test("has to be extracted, and to have keys", async () => {
    const { run, code, configure } = createProject({ keys: true });

    code("a.ts", 't("a", "One")');
    await run("extract");
    code("a.ts", 't("a", "Two")');

    expect((await run("keyless")).lines).toEqual([
      'The code changed. Run "gloss extract" first.',
    ]);

    configure({ keys: false });

    expect((await run("keyless")).lines).toEqual([
      'There are no keys, as gloss.config.ts has no "keys: true".',
    ]);
  });
});

describe("what would be lost", () => {
  test("words that no key in the code asks for stop it", async () => {
    const { run, code, say, read } = createProject({ keys: true });
    const words = 't("a", "One")';

    code("a.ts", words);
    await run("add", "uk");
    say("uk", { a: "Один", b: "Два" });

    expect(await run("keyless")).toEqual({
      code: 2,
      lines: [
        'Nothing was written, as no text in the code asks for "b". "gloss extract --prune" takes such words out.',
      ],
    });
    expect(read("src/a.ts")).toBe(words);
  });

  test("a translation that asks for another one by its key stops it", async () => {
    const { run, code, say, read } = createProject({
      keys: true,
      adapter: () => i18next(),
    });

    const words = 't("brand", "Shop"); t("hi", "Hello")';

    code("a.ts", words);
    await run("add", "uk");
    say("uk", { brand: "Крамниця", hi: "Привіт у $t(brand)" });

    expect(await run("keyless")).toEqual({
      code: 2,
      lines: [
        'Nothing was written, as $t(…) asks for a key that goes away. Write the words out in "hi".',
      ],
    });
    expect(read("src/a.ts")).toBe(words);

    code("a.ts", 't("brand", "Shop"); t("hi", "Hello at $t(brand)")');
    say("uk", { brand: "Крамниця", hi: "Привіт" });
    await run("extract");

    expect((await run("keyless")).code).toBe(2);
  });
});

describe("the translations", () => {
  test("come along, and the next extract has nothing to do", async () => {
    const { run, code, say, get, read, configure } = createProject({
      keys: true,
    });

    const readAll = () =>
      ["uk", "gloss.lock"].map((name) => read(`languages/${name}.json`));

    code("a.ts", 't("Cart.title", "Cart"); t("Home.cart", "Cart")');
    code("b.ts", '// Translators: hi\nt("Hi", "Hello {name}", { name })');
    await run("add", "uk");
    say("uk", { "Home.cart": "Кошик", Hi: "Привіт {name}" });
    await run("extract");
    await run("keyless");
    configure({ keys: false });

    expect(get("uk")).toEqual({
      Cart: "Кошик",
      "Hello {name}": "Привіт {name}",
    });
    expect(get("gloss.lock")).toEqual({
      Cart: { text: "Cart", at: ["a.ts"] },
      "Hello {name}": { text: "Hello {name}", note: "hi", at: ["b.ts"] },
    });

    const before = readAll();

    expect(await run("extract")).toEqual({
      code: 0,
      lines: ["2 texts, 0 new, 0 gone"],
    });
    expect(readAll()).toEqual(before);
    expect((await run("check")).code).toBe(0);
  });

  test("two meanings stay two, with the shortest names that tell them apart", async () => {
    const { run, code, say, get, read, configure } = createProject({
      keys: true,
    });

    code(
      "a.ts",
      [
        't("Menu.open", "Open");',
        't("File.open", "Open");',
        't("Door.isOpen", "Open");',
        't("Shop.state.open", "Open");',
        't("new", "New");',
        't("Mail.new", "New");',
      ].join("\n"),
    );
    await run("add", "uk", "de");
    say("uk", {
      "Menu.open": "Відчинити",
      "File.open": "Відчинити",
      "Door.isOpen": "Відчинено",
      new: "Новий",
      "Mail.new": "Нові",
    });
    say("de", { "Shop.state.open": "Offen", "Menu.open": "Öffnen" });

    expect(await run("keyless")).toEqual({
      code: 0,
      lines: [
        "6 calls, 6 keys, 4 texts left",
        '"Open" means "File.open", "isOpen", so it is t.as(…) now',
        '"New" means "Mail.new", "new", so it is t.as(…) now',
        DONE,
      ],
    });
    expect(read("src/a.ts").split("\n")).toEqual([
      't.as("File.open", "Open");',
      't.as("File.open", "Open");',
      't.as("isOpen", "Open");',
      't.as("isOpen", "Open");',
      't.as("new", "New");',
      't.as("Mail.new", "New");',
    ]);
    expect(get("uk")).toEqual({
      "New [Mail.new]": "Нові",
      "New [new]": "Новий",
      "Open [File.open]": "Відчинити",
      "Open [isOpen]": "Відчинено",
    });
    expect(get("de")).toEqual({
      "New [Mail.new]": "",
      "New [new]": "",
      "Open [File.open]": "Öffnen",
      "Open [isOpen]": "Offen",
    });

    configure({ keys: false });

    expect((await run("extract")).lines).toEqual(["4 texts, 0 new, 0 gone"]);
  });

  test("wait for a look only when nobody looked at them under any key", async () => {
    const { run, code, get } = createProject({
      keys: true,
      model: async () => ({ a: "Один", b: "Один", c: "Два" }),
    });

    code("a.ts", 't("a", "One"); t("b", "One"); t("c", "Two")');
    await run("add", "uk");
    await run("translate");
    await run("approve", "uk", "a");
    await run("keyless");

    expect(get("gloss.lock")).toEqual({
      One: { text: "One", at: ["a.ts"] },
      Two: { text: "Two", at: ["a.ts"], review: { uk: "Два" } },
    });
  });

  test("keep the forms of i18next", async () => {
    const { run, code, say, get, configure } = createProject({
      keys: true,
      adapter: () => i18next(),
    });

    code("a.ts", 't("Cart.days", "{{count}} days", { count })');
    await run("add", "en", "de");
    say("en", { "Cart.days_one": "{{count}} day" });
    say("de", {
      "Cart.days_one": "{{count}} Tag",
      "Cart.days_other": "{{count}} Tage",
    });
    await run("extract");
    await run("keyless");
    configure({ keys: false });

    expect(get("de")).toEqual({
      "{{count}} days_one": "{{count}} Tag",
      "{{count}} days_other": "{{count}} Tage",
    });
    expect(get("en")).toHaveProperty(["{{count}} days_one"], "{{count}} day");
    expect((await run("extract")).lines).toEqual(["1 text, 0 new, 0 gone"]);
  });
});
