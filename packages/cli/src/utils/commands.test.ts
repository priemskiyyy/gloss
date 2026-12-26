import { existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { i18next } from "@priemskiyyy/gloss-i18next";
import { createProject } from "src/utils/createProject.fixture";
import { describe, expect, test } from "vitest";

const CART = `<p>{// Translators: the button of the cart
t("Pay {sum} now", { sum })}{t.as("verb", "Open")}{gloss.t("{count, plural, one {# item} other {# items}}", { count })}</p>;`;

const PLURAL = "{count, plural, one {# item} other {# items}}";

const UKRAINIAN =
  "{count, plural, one {# товар} few {# товари} many {# товарів} other {# товару}}";

describe("from the first text to a clean check", () => {
  test("a new language has every text, and waits for its words", async () => {
    const { run, code, get } = createProject();

    code("Cart.tsx", CART);

    expect(await run("add", "uk")).toEqual({
      code: 0,
      lines: ["3 texts, 3 new, 0 gone"],
    });
    expect(get("uk")).toEqual({
      "Open [verb]": "",
      "Pay {sum} now": "",
      [PLURAL]: "",
    });
    expect(get("languages")["uk"]).toEqual({
      en: "Ukrainian",
      uk: "Українська",
    });
    expect(get("gloss.lock")["Pay {sum} now"]).toEqual({
      text: "Pay {sum} now",
      note: "the button of the cart",
      at: ["Cart.tsx"],
    });
    expect((await run("check")).lines).toEqual([
      'uk  "Open [verb]"  is not translated',
      'uk  "Pay {sum} now"  is not translated',
      `uk  "${PLURAL}"  is not translated`,
      "uk  0 of 3 texts",
      "3 things to do.",
    ]);
  });

  test("a translation that is there is fine", async () => {
    const { run, code, say } = createProject();

    code("Cart.tsx", CART);
    await run("add", "uk");
    say("uk", {
      "Open [verb]": "Відчинити",
      "Pay {sum} now": "Сплатити {sum}",
      [PLURAL]: UKRAINIAN,
    });

    expect(await run("check")).toEqual({
      code: 0,
      lines: ["uk  3 of 3 texts", "All texts are fine."],
    });
  });

  test("nothing changes when nothing changed, also when a line moved", async () => {
    const { run, code, read } = createProject();
    const files = ["uk", "gloss.lock", "languages"];
    const readAll = () => files.map((name) => read(`languages/${name}.json`));

    code("Cart.tsx", CART);
    await run("add", "uk");

    const before = readAll();

    code("Cart.tsx", `// a new line\n${CART}`);
    await run("extract");

    expect(readAll()).toEqual(before);
  });
});

describe("a text that changed a little", () => {
  test("keeps its translation, until somebody looked or changed it", async () => {
    const { run, code, get, say } = createProject();

    code("Cart.tsx", 't("Pay {sum} now", { sum })');
    await run("add", "uk");
    say("uk", { "Pay {sum} now": "Сплатити {sum}" });

    expect((await run("check")).code).toBe(0);

    code("Cart.tsx", 't("Pay {sum} right now", { sum })');

    expect((await run("check")).lines[0]).toBe(
      'the code changed. Run "gloss extract"',
    );
    expect((await run("extract")).lines).toEqual([
      "1 text, 0 new, 0 gone",
      '"Pay {sum} now" is now "Pay {sum} right now", and its translations wait for a look',
    ]);
    expect((await run("check")).lines).toEqual([
      'uk  "Pay {sum} right now"  "Сплатити {sum}"  waits for somebody to look',
      "uk  1 of 1 text, 1 of them wait for a look",
      "1 thing to do.",
    ]);

    await run("extract");

    expect((await run("check")).code).toBe(1);

    say("uk", { "Pay {sum} right now": "Сплатити {sum} зараз" });

    expect((await run("check")).code).toBe(0);

    await run("extract");

    expect(get("gloss.lock")["Pay {sum} right now"]).toEqual({
      text: "Pay {sum} right now",
      at: ["Cart.tsx"],
    });
  });

  test("without a translation there is nothing to look at", async () => {
    const { run, code, get } = createProject();

    code("Cart.tsx", 't("Pay {sum} now", { sum })');
    await run("add", "uk");
    code("Cart.tsx", 't("Pay {sum} right now", { sum })');
    await run("extract");

    expect(get("gloss.lock")["Pay {sum} right now"]).toEqual({
      text: "Pay {sum} right now",
      at: ["Cart.tsx"],
    });
  });
});

describe("a text that is new, or gone", () => {
  test("another meaning begins with the words of the text, and waits for a look", async () => {
    const { run, code, get, say } = createProject();

    code("Door.tsx", 't("Open")');
    await run("add", "uk");
    say("uk", { Open: "Відчинити" });
    code("Door.tsx", 't("Open"); t.as("state", "Open")');

    expect((await run("extract")).lines).toEqual([
      "2 texts, 1 new, 0 gone",
      '"Open [state]" begins with the translations of "Open", and they wait for a look',
    ]);
    expect(get("uk")).toEqual({
      Open: "Відчинити",
      "Open [state]": "Відчинити",
    });
    expect((await run("check")).lines[0]).toBe(
      'uk  "Open [state]"  "Відчинити"  waits for somebody to look',
    );
  });

  test("another meaning in place of the text waits for a look too", async () => {
    const { run, code, get, say } = createProject();

    code("Door.tsx", 't("Open")');
    await run("add", "uk");
    say("uk", { Open: "Відчинити" });
    code("Door.tsx", 't.as("state", "Open")');
    await run("extract");

    expect(get("uk")).toEqual({ "Open [state]": "Відчинити" });
    expect((await run("check")).lines[0]).toBe(
      'uk  "Open [state]"  "Відчинити"  waits for somebody to look',
    );
  });

  test("whoever wrote the words for the new text already is believed", async () => {
    const { run, code, get, say } = createProject();

    code("Cart.tsx", 't("Pay now")');
    await run("add", "uk");
    say("uk", { "Pay now": "Сплатити", "Pay now!": "Сплатити!" });
    code("Cart.tsx", 't("Pay now!")');
    await run("extract");

    expect(get("uk")).toEqual({ "Pay now!": "Сплатити!" });
    expect((await run("check")).code).toBe(0);
  });

  test("one that is gone takes its translation along, and that is told", async () => {
    const { run, code, get, say } = createProject();

    code("a.ts", 't("One"); t("Something else"); t("Never said")');
    await run("add", "uk", "de");
    say("uk", { One: "Один", "Something else": "Щось інше" });
    say("de", { "Something else": "Etwas anderes" });
    code("a.ts", 't("One")');

    expect((await run("check")).lines[0]).toContain("the code changed");
    expect((await run("extract")).lines).toEqual([
      "1 text, 0 new, 2 gone",
      '"Something else" lost its words in de, uk',
    ]);
    expect(get("uk")).toEqual({ One: "Один" });
    expect(get("de")).toEqual({ One: "" });
  });

  test("a wrong folder does not throw all translations away", async () => {
    const { run, code, get } = createProject();

    code("a.ts", 't("One")');
    await run("add", "uk");
    code("a.ts", "");

    const { code: status, lines } = await run("extract");

    expect(status).toBe(2);
    expect(lines[0]).toMatch(
      /^There is no text in .*src, and there were 1 the last time\. Nothing was written\.$/,
    );
    expect(get("uk")).toEqual({ One: "" });
  });
});

describe("translations that nobody may lose", () => {
  const MANY = Array.from({ length: 24 }, (_, index) => `Text ${index}`);
  const write = (texts: string[]) => texts.map((text) => `t("${text}")`).join();

  const begin = async () => {
    const project = createProject();

    project.code("a.ts", write(MANY));
    await project.run("add", "uk");
    project.say("uk", Object.fromEntries(MANY.map((text) => [text, "Текст"])));

    return project;
  };

  test("words from before Gloss stay, until somebody says that they may go", async () => {
    const { run, code, get, say } = createProject({ keys: true });

    code("a.ts", 't("Cart.title", "Cart")');
    say("uk", { Cart: { title: "Кошик", old: "Старе", empty: "" }, a: "А" });
    say("de", { Cart: { title: "Korb", old: "Alt" } });

    expect(await run("extract")).toEqual({
      code: 0,
      lines: [
        "1 text, 1 new, 0 gone",
        '"Cart.old" has words in de, uk, and no text in the code',
        '"a" has words in uk, and no text in the code',
        'They stay. "gloss extract --prune" takes them out.',
      ],
    });
    expect(get("uk")).toEqual({
      "Cart.title": "Кошик",
      "Cart.old": "Старе",
      a: "А",
    });
    expect((await run("extract")).lines).toHaveLength(4);
    expect((await run("extract", "--prune")).lines).toEqual([
      "1 text, 0 new, 0 gone",
      '"Cart.old" lost its words in de, uk',
      '"a" lost its words in uk',
    ]);
    expect(get("uk")).toEqual({ "Cart.title": "Кошик" });
  });

  test("words without a lock find their text again", async () => {
    const { run, code, get, folder } = await begin();

    rmSync(`${folder}/languages/gloss.lock.json`);
    code("a.ts", write(MANY.slice(0, 3)));

    expect((await run("extract")).lines.at(-1)).toContain("They stay.");

    code("a.ts", write(MANY));
    await run("extract");

    expect(Object.values(get("uk"))).toEqual(MANY.map(() => "Текст"));
  });

  test("most of them at once is no change of the code, but a wrong folder", async () => {
    const { run, code, get, read } = await begin();

    const before = [
      read("languages/uk.json"),
      read("languages/gloss.lock.json"),
    ];

    code("a.ts", write(MANY.slice(0, 11)));

    const { code: status, lines } = await run("extract");

    expect(status).toBe(1);
    expect(lines).toEqual([
      "Nothing was written, or the translations of 13 of 24 texts would be lost:",
      ...MANY.slice(11)
        .toSorted()
        .map((text) => `"${text}" has words in uk`),
      expect.stringMatching(
        /^Is .*src the right folder\? "gloss extract --prune" lets them go\.$/,
      ),
    ]);
    expect([
      read("languages/uk.json"),
      read("languages/gloss.lock.json"),
    ]).toEqual(before);
    expect((await run("extract", "--prune")).lines[0]).toBe(
      "11 texts, 0 new, 13 gone",
    );
    expect(Object.keys(get("uk"))).toHaveLength(11);
  });

  test("half of them may go", async () => {
    const { run, code } = await begin();

    code("a.ts", write(MANY.slice(0, 12)));

    expect((await run("extract")).code).toBe(0);
  });

  test("a text that nobody can read may be the one that is gone", async () => {
    const { run, code, get, say } = createProject();

    code("a.ts", 't("Pay now"); t("Leave")');
    await run("add", "uk");
    say("uk", { "Pay now": "Сплатити", Leave: "Вийти" });
    code("a.ts", 't("Pay " + when); t("Leave")');

    expect(await run("extract")).toEqual({
      code: 1,
      lines: [
        "Nothing was written, or the translations of 1 of 2 texts would be lost:",
        '"Pay now" has words in uk',
        "a.ts:1 is put together while the app runs, so nobody can translate it",
        '"gloss extract --prune" lets them go.',
      ],
    });
    expect(get("uk")).toEqual({ "Pay now": "Сплатити", Leave: "Вийти" });
  });

  test("a long list is cut, and the JSON has all of it", async () => {
    const { run, code, say } = createProject();

    code("a.ts", 't("One")');
    say("uk", Object.fromEntries(MANY.map((text) => [text, "Текст"])));

    const { lines } = await run("extract");

    expect(lines).toHaveLength(23);
    expect(lines.at(-2)).toBe("… and 4 more, which --json lists");

    const report: unknown = JSON.parse(
      (await run("extract", "--json")).lines.join("\n"),
    );

    expect(report).toMatchObject({
      isWritten: true,
      kept: MANY.toSorted().map((id) => ({ id, words: { uk: "Текст" } })),
    });
  });

  test("what the file of the source says otherwise is told, as the code wins", async () => {
    const { run, code, get, say } = createProject({
      keys: true,
      adapter: () => i18next(),
    });

    code("a.ts", 't("title", "Cart"); t("pay", "Pay")');
    say("en", { title: "Your cart", pay: "Pay" });

    expect((await run("extract")).lines).toEqual([
      "2 texts, 2 new, 0 gone",
      '"title" lost its words in en',
    ]);
    expect(get("en")).toEqual({});
  });

  test("a new language is not begun when nothing is written", async () => {
    const { run, code, folder } = await begin();

    code("a.ts", write(MANY.slice(0, 3)));

    expect((await run("add", "de")).code).toBe(1);
    expect(existsSync(`${folder}/languages/de.json`)).toBe(false);
  });

  test("a file that cannot be written leaves the others as they were", async () => {
    const { run, code, read, folder } = await begin();
    const before = read("languages/gloss.lock.json");

    code("a.ts", write([...MANY, "One more"]));
    // The draft of uk.json cannot be written, as a folder has its name. The one of the lock was written before.
    mkdirSync(`${folder}/languages/uk.json.${process.pid}.tmp`, {
      recursive: true,
    });

    const { code: status, lines } = await run("extract");

    expect(status).toBe(2);
    expect(lines[0]).toMatch(/^Nothing was written: /);
    expect(read("languages/gloss.lock.json")).toBe(before);
    expect(
      readdirSync(`${folder}/languages`).filter((name) =>
        name.startsWith("gloss.lock.json."),
      ),
    ).toEqual([]);
  });

  test("a file of names that cannot be read stops it before anything is written", async () => {
    const { run, code, put, read } = await begin();
    const before = read("languages/uk.json");

    code("a.ts", write([...MANY, "One more"]));
    put("languages/languages.json", "<<<<<<< HEAD");

    expect((await run("extract")).code).toBe(2);
    expect(read("languages/uk.json")).toBe(before);
  });
});

describe("with keys", () => {
  test("a call that has only its key is told as that", async () => {
    const { run, code } = createProject({ keys: true });

    code("a.ts", 't("Cart.title"); t("Cart.sum", { sum })');

    expect((await run("extract")).lines.slice(1)).toEqual([
      'a.ts:1 has a key and no text. Write the text next to it, as in t("Cart.title", "Cart")',
      'a.ts:1 has a key and no text. Write the text next to it, as in t("Cart.title", "Cart")',
    ]);
  });

  test("a key of <Trans> is told, as only t(…) is read", async () => {
    const { run, code } = createProject({ keys: true });

    code(
      "a.tsx",
      `t("Cart.title", "Cart");
// <Trans i18nKey="Cart.old" />
<Trans i18nKey="Cart.terms" defaults="Read the <b>terms</b>" />;
<Kit.Trans
  t={t}
  i18nKey={isNew ? "Cart.new" : "Cart.used"}
/>;`,
    );

    const { code: exit, lines } = await run("extract");

    expect(exit).toBe(1);
    expect(lines).toEqual([
      "1 text, 1 new, 0 gone",
      "a.tsx:3 gives a key to <Trans>, and Gloss reads only t(…). Write it as a t(…) whose tags are values",
      "a.tsx:4 gives a key to <Kit.Trans>, and Gloss reads only t(…). Write it as a t(…) whose tags are values",
    ]);
    expect((await run("keyless")).lines[0]).toContain("Repair these first");
  });

  test("a text that changed waits, and one key has one text", async () => {
    const { run, code, say } = createProject({ keys: true });

    code("a.ts", 't("a", "One")');
    await run("add", "uk");
    say("uk", { a: "Один" });

    expect((await run("check")).code).toBe(0);

    code("a.ts", 't("a", "Two");\nt("a", "Three");');

    expect(await run("extract")).toEqual({
      code: 1,
      lines: [
        "1 text, 0 new, 0 gone",
        'a.ts:2: "a" has another text at a.ts:1',
        '"One" is now "Two", and its translations wait for a look',
      ],
    });
    expect((await run("check")).lines).toEqual([
      'a.ts:2: "a" has another text at a.ts:1',
      'uk  a  "Two"  "Один"  waits for somebody to look',
      "uk  1 of 1 text, 1 of them wait for a look",
      "2 things to do.",
    ]);
  });

  test("a key that changed takes the translation along, and nobody has to look", async () => {
    const { run, code, get, say } = createProject({ keys: true });

    code("a.ts", 't("Cart.title", "Cart")');
    await run("add", "uk");
    say("uk", { "Cart.title": "Кошик" });
    code("a.ts", 't("Basket.title", "Cart")');

    expect((await run("extract")).lines).toEqual(["1 text, 0 new, 0 gone"]);
    expect(get("uk")).toEqual({ "Basket.title": "Кошик" });
    expect((await run("check")).code).toBe(0);
  });

  test("a file with groups in each other is read as i18next does", async () => {
    const { run, code, get, say } = createProject({ keys: true });

    code("a.ts", 't("Cart.title", "Cart"); t("Cart.pay", "Pay")');
    say("uk", { Cart: { title: "Кошик", pay: "Сплатити" } });
    await run("extract");

    expect(get("uk")).toEqual({
      "Cart.pay": "Сплатити",
      "Cart.title": "Кошик",
    });
  });
});

describe("what the code says", () => {
  test("a text that is put together is named with its place", async () => {
    const { run, code } = createProject();

    code("a.ts", 't("a" + "b");\nt("Hello " + name);');

    expect(await run("extract")).toEqual({
      code: 1,
      lines: [
        "1 text, 1 new, 0 gone",
        "a.ts:2 is put together while the app runs, so nobody can translate it",
      ],
    });
    expect((await run("check")).lines).toEqual([
      "a.ts:2 is put together while the app runs, so nobody can translate it",
      "1 thing to do.",
    ]);
  });

  test("a text in the code may be broken too", async () => {
    const { run, code } = createProject();

    code(
      "a.ts",
      't("Hello {name", { name }); t("{n, plural, other {# days}}", { n })',
    );
    await run("extract");

    expect(await run("check")).toEqual({
      code: 1,
      lines: [
        'en  "Hello {name"  is broken: Unexpected message end at line 1 col 12',
        'en  "{n, plural, other {# days}}"  odd: {n} has no form "one"',
        "1 thing to do.",
      ],
    });
  });

  test("a file with a mistake stops everything, before a text is lost", async () => {
    const { run, code, read } = createProject();

    code("a.ts", 't("One");\nt("Two");');
    await run("add", "uk");

    const before = read("languages/uk.json");

    code("a.ts", '<<<<<<< HEAD\nt("One");');

    const { code: status, lines } = await run("extract");

    expect(status).toBe(2);
    expect(lines[0]).toContain("a.ts:1 has a mistake");
    expect(read("languages/uk.json")).toBe(before);
  });

  test("notes and files from everywhere are kept, always in the same order", async () => {
    const { run, code, put, get } = createProject();

    code("b/B.tsx", '// Translators: a title\nt("Cart")');
    code("a.ts", '// Translators: a button\nt("Cart")');
    code("a/c.mts", 't("Cart"); // Translators: a title');
    put("src/a.test.ts", 't("Not here")');
    put("src/types.d.ts", 't("Not here")');
    put("src/node_modules/x/a.ts", 't("Not here")');
    put("src/.cache/a.ts", 't("Not here")');
    put("src/__tests__/a.ts", 't("Not here")');
    put("src/notes.md", 't("Not here")');
    await run("extract");

    expect(get("gloss.lock")).toEqual({
      Cart: {
        text: "Cart",
        note: "a title / a button",
        at: ["a.ts", "a/c.mts", "b/B.tsx"],
      },
    });
  });

  test("a folder called build is code, unless it stands next to a package.json", async () => {
    const { run, put, get } = createProject({ code: "." });

    put("package.json", "{}");
    put("app.ts", 't("App")');
    put("dist/app.js", 't("Built")');
    put("src/build/House.tsx", 't("House")');
    await run("extract");

    expect(Object.keys(get("gloss.lock"))).toEqual(["App", "House"]);
  });
});

describe("approve", () => {
  const begin = async () => {
    const project = createProject({ keys: true });

    project.code("a.ts", 't("a", "One"); t("b", "Two"); t("c", "Three")');
    await project.run("add", "uk", "de");
    project.say("uk", { a: "Один", b: "Два", c: "Три" });
    project.say("de", { a: "Eins", b: "Zwei", c: "Drei" });
    project.code("a.ts", 't("a", "One!"); t("b", "Two!"); t("c", "Three")');
    await project.run("extract");

    return project;
  };

  test("a language, or only some of its texts, by key or by text", async () => {
    const { run, get } = await begin();

    expect(await run("approve", "uk", "b", "One!")).toEqual({
      code: 0,
      lines: ["2 texts approved"],
    });
    expect(get("gloss.lock")).toMatchObject({
      a: { review: { de: "Eins" } },
      b: { review: { de: "Zwei" } },
    });
    expect((await run("approve", "de")).lines).toEqual(["2 texts approved"]);
    expect(get("gloss.lock")).toEqual({
      a: { text: "One!", at: ["a.ts"] },
      b: { text: "Two!", at: ["a.ts"] },
      c: { text: "Three", at: ["a.ts"] },
    });
    expect((await run("check")).code).toBe(0);
  });

  test("a text that does not wait is told, as it may be mistyped", async () => {
    const { run } = await begin();

    expect(await run("approve", "uk", "a", "c", "nothing")).toEqual({
      code: 1,
      lines: [
        "1 text approved",
        '"c" does not wait for anybody',
        '"nothing" does not wait for anybody',
      ],
    });
  });

  test("a language that is not there", async () => {
    const { run } = await begin();

    expect(await run("approve", "fr")).toEqual({
      code: 2,
      lines: ['There is no file for "fr". "gloss add fr" makes one.'],
    });
  });
});

describe("languages", () => {
  test("check may be about one of them", async () => {
    const { run, code, say } = createProject();

    code("a.ts", 't("One")');
    await run("add", "uk", "de");
    say("uk", { One: "Один" });

    expect((await run("check", "uk")).lines).toEqual([
      "uk  1 of 1 text",
      "All texts are fine.",
    ]);
    expect((await run("check")).code).toBe(1);
  });

  test("one that is there already keeps its words", async () => {
    const { run, code, get, say } = createProject();

    code("a.ts", 't("One")');
    say("uk", { One: "Один" });
    await run("add", "uk");

    expect(get("uk")).toEqual({ One: "Один" });
  });

  test("a name that somebody wrote stays", async () => {
    const { run, code, get, say } = createProject();

    code("a.ts", 't("One")');
    say("languages", { en: { en: "English (UK)" }, uk: "nonsense" });
    await run("add", "uk");

    expect(get("languages")).toEqual({
      en: { en: "English (UK)", uk: "Англійська" },
      uk: { en: "Ukrainian", uk: "Українська" },
    });
  });

  test("a file of names that holds something else is written again", async () => {
    const { run, code, get, put } = createProject();

    code("a.ts", 't("One")');
    put("languages/languages.json", "[]");
    await run("extract");

    expect(get("languages")).toEqual({ en: { en: "English" } });
  });

  test("the source needs no file, but for the forms of i18next", async () => {
    const icu = createProject();

    icu.code("a.ts", 't("One")');

    expect(await icu.run("add", "en")).toEqual({
      code: 2,
      lines: [
        '"en" is the language of the texts in the code, so it needs no file.',
      ],
    });

    const { run, code, get, say } = createProject({ adapter: () => i18next() });

    code("a.ts", 't("One"); t("{{count}} days", { count })');
    await run("add", "en");

    expect(get("en")).toEqual({
      "{{count}} days_one": "",
      "{{count}} days_other": "",
    });

    say("en", {
      "{{count}} days_one": "{{count}} day",
      "{{count}} days_other": "{{count}} days",
    });

    expect(await run("check")).toEqual({
      code: 0,
      lines: ["All texts are fine."],
    });
  });
});

describe("i18next", () => {
  const begin = async () => {
    const project = createProject({ adapter: () => i18next() });

    project.code("a.ts", 't("{{count}} days", { count })');
    await project.run("add", "uk");

    return project;
  };

  const WORDS = {
    "{{count}} days_one": "{{count}} день",
    "{{count}} days_few": "{{count}} дні",
    "{{count}} days_many": "{{count}} днів",
    "{{count}} days_other": "{{count}} дня",
  };

  test("has a place for each form, and keeps them", async () => {
    const { run, get, say } = await begin();

    expect(Object.keys(get("uk"))).toEqual(Object.keys(WORDS));

    say("uk", WORDS);
    await run("extract");

    expect(get("uk")).toEqual(WORDS);
    expect(await run("check")).toEqual({
      code: 0,
      lines: [
        'en  "{{count}} days"  odd: says every number with the same form. "gloss add en" makes room for the others',
        "uk  1 of 1 text",
        "Nothing is wrong, and 1 thing looks odd.",
      ],
    });
  });

  test("a form that nobody filled is still to do", async () => {
    const { run, say } = await begin();

    say("uk", { ...WORDS, "{{count}} days_few": "" });

    expect((await run("check", "uk")).lines.slice(1)).toEqual([
      `uk  "{{count}} days"  "{{count}} день\\n{{count}} днів\\n{{count}} дня"  has no words for "few"`,
      "uk  0 of 1 text",
      "1 thing to do.",
    ]);
  });

  test("the forms come along with a text that changed", async () => {
    const { run, code, get, say } = await begin();

    say("uk", WORDS);
    code("a.ts", 't("{{count}} days left", { count })');
    await run("extract");

    expect(get("uk")).toEqual({
      "{{count}} days left_one": "{{count}} день",
      "{{count}} days left_few": "{{count}} дні",
      "{{count}} days left_many": "{{count}} днів",
      "{{count}} days left_other": "{{count}} дня",
    });
    expect((await run("approve", "uk")).lines).toEqual(["1 text approved"]);
  });

  test("the forms of the source are looked at like any translation", async () => {
    const { run, code, say } = createProject({ adapter: () => i18next() });

    code("a.ts", 't("{{count}} days", { count })');
    await run("add", "en");
    say("en", {
      "{{count}} days_one": "{{count}} day",
      "{{count}} days_other": "{{count}} days",
    });

    expect((await run("check")).code).toBe(0);

    code("a.ts", 't("{{count}} days for {{who}}", { count, who })');
    await run("extract");

    expect(await run("check")).toEqual({
      code: 1,
      lines: [
        'en  "{{count}} days for {{who}}"  "{{count}} day\\n{{count}} days"  waits for somebody to look',
        'en  "{{count}} days for {{who}}"  "{{count}} day\\n{{count}} days"  lost {who}',
        "2 things to do.",
      ],
    });

    say("en", {
      "{{count}} days for {{who}}_one": "{{count}} day for {{who}}",
      "{{count}} days for {{who}}_other": "",
    });

    expect((await run("check")).lines).toContain(
      'en  "{{count}} days for {{who}}"  "{{count}} day for {{who}}"  has no words for "other"',
    );
  });

  test("a key that ends like a form is a text of its own", async () => {
    const { run, code, get, say } = createProject({
      keys: true,
      adapter: () => i18next(),
    });

    code("a.ts", 't("reason", "Why"); t("reason_other", "Something else")');
    await run("add", "uk");
    say("uk", { reason: "", reason_other: "Щось інше" });
    await run("extract");

    expect(get("uk")).toEqual({ reason: "", reason_other: "Щось інше" });
    expect((await run("check")).lines[0]).toBe(
      'uk  reason  "Why"  is not translated',
    );
  });

  test("a text that lost its number keeps the last of its forms", async () => {
    const { run, code, get, say } = await begin();

    say("uk", WORDS);
    code("a.ts", 't("{{n}} days", { n })');
    await run("extract");

    expect(get("uk")).toEqual({ "{{n}} days": "{{count}} дня" });
    expect((await run("check")).lines[0]).toContain("waits for somebody");
  });

  test("one text for all numbers is enough, when somebody wrote it", async () => {
    const { run, get, say } = await begin();

    say("uk", { "{{count}} days": "Днів: {{count}}" });
    await run("extract");

    expect(get("uk")).toEqual({ "{{count}} days": "Днів: {{count}}" });
    expect((await run("check")).code).toBe(0);
  });
});

describe("files that somebody else wrote", () => {
  test("an entry that is there twice after a merge is named", async () => {
    const { run, code, put } = createProject({ keys: true });

    code("a.ts", 't("Cart.save", "Save")');
    put(
      "languages/uk.json",
      '{ "Cart": { "save": "Зберегти", "no": "Ні", "save": "" } }',
    );

    const { code: status, lines } = await run("extract");

    expect(status).toBe(2);
    expect(lines[0]).toMatch(/uk\.json cannot be read: holds "save" twice$/);
  });

  test("a language that is written with the wrong sign is named", async () => {
    const { run, code, say } = createProject();

    code("a.ts", 't("One")');
    say("pt_BR", { One: "Um" });

    const { code: status, lines } = await run("check");

    expect(status).toBe(2);
    expect(lines[0]).toMatch(
      /^Nobody reads .*pt_BR\.json\. Call it pt-BR\.json\.$/,
    );
  });

  test.each([
    ["uk", "<<<<<<< HEAD", /uk\.json cannot be read: .*JSON/],
    ["uk", "[]", /uk\.json cannot be read: holds no object with texts/],
    ["uk", '{ "a": 1 }', /uk\.json cannot be read: holds no object with texts/],
    ["gloss.lock", "[]", /gloss\.lock\.json cannot be read: holds no object/],
    ["gloss.lock", '{ "a": 1 }', /holds something else under "a"/],
    ["gloss.lock", '{ "a": { "text": "a", "at": [1] } }', /something else/],
  ])("%s.json with %s is named", async (name, words, said) => {
    const { run, code, put } = createProject();

    code("a.ts", 't("One")');
    put(`languages/${name}.json`, words);

    const { code: status, lines } = await run("extract");

    expect(status).toBe(2);
    expect(lines.join("\n")).toMatch(said);
  });

  test("a formatter may write them in its own way", async () => {
    const { run, code, read, put, get } = createProject();

    code("a.ts", 't("One")');
    await run("add", "uk");

    const compact = JSON.stringify(get("gloss.lock"));

    put("languages/gloss.lock.json", compact);
    await run("extract");

    expect(read("languages/gloss.lock.json")).toBe(compact);
  });
});

describe("for a program", () => {
  test("every report is JSON too", async () => {
    const { run, code, say } = createProject();

    const read = async (...given: string[]) => {
      const { lines } = await run(...given, "--json");
      const json: unknown = JSON.parse(lines.join("\n"));

      return json;
    };

    code("a.ts", 't("Pay {sum}", { sum })');

    expect(await read("add", "uk")).toEqual({
      isWritten: true,
      texts: 1,
      new: ["Pay {sum}"],
      gone: [],
      changed: [],
      lost: [],
      kept: [],
      problems: [],
    });

    say("uk", { "Pay {sum}": "Сплатити" });

    expect(await read("check")).toEqual({
      findings: [
        {
          kind: "wrong",
          language: "uk",
          id: "Pay {sum}",
          text: "Pay {sum}",
          words: "Сплатити",
          said: "lost {sum}",
        },
      ],
      languages: { uk: { texts: 1, translated: 1, waiting: 0 } },
    });
    expect(await read("approve", "uk")).toEqual({ approved: [], unknown: [] });
  });
});
