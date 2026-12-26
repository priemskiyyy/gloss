import { i18next } from "@priemskiyyy/gloss-i18next";
import type { Task } from "src/types/Task";
import { createModel } from "src/utils/createModel";
import { createProject } from "src/utils/createProject.fixture";
import { describe, expect, test } from "vitest";

type Answers = { [id: string]: string };

/** A model that gives these answers one after the other, and remembers what it was asked for. */
const createAnswers = (...answers: Answers[]) => {
  const asked: Task[] = [];

  return {
    asked,
    model: async (task: Task) => {
      asked.push(task);

      return answers[asked.length - 1] ?? {};
    },
  };
};

const CART = `
// Translators: the button of the cart
t("Pay {sum} now", { sum });
t("Hello {name}", { name });`;

describe("what the model is asked for", () => {
  test("is only what is missing, with the note and the files", async () => {
    const { asked, model } = createAnswers({
      "Pay {sum} now": "Оплатити {sum}",
    });

    const { run, code, say } = createProject({ model });

    code("Cart.tsx", CART);
    await run("add", "uk");
    say("uk", { "Hello {name}": "Привіт {name}" });
    await run("translate");

    expect(asked).toEqual([
      {
        from: "en",
        to: "uk",
        syntax: "icu",
        texts: [
          {
            id: "Pay {sum} now",
            text: "Pay {sum} now",
            form: null,
            note: "the button of the cart",
            files: ["Cart.tsx"],
            refused: null,
          },
        ],
      },
    ]);
  });

  test("is nothing when nothing is missing", async () => {
    const { asked, model } = createAnswers();
    const { run, code, say } = createProject({ model });

    code("a.ts", 't("One")');
    await run("add", "uk");
    say("uk", { One: "Один" });

    expect(await run("translate")).toEqual({
      code: 0,
      lines: ["uk  nothing new"],
    });
    expect(asked).toEqual([]);
  });

  test("is about the languages that somebody named", async () => {
    const { asked, model } = createAnswers({ One: "Один" });
    const { run, code, get } = createProject({ model });

    code("a.ts", 't("One")');
    await run("add", "uk", "de");
    await run("translate", "uk");

    expect(asked.map(({ to }) => to)).toEqual(["uk"]);
    expect(get("de")).toEqual({ One: "" });
    expect(await run("translate", "fr")).toEqual({
      code: 2,
      lines: ['There is no file for "fr". "gloss add fr" makes one.'],
    });
  });

  test("comes in pieces, and never with half of the forms of a text", async () => {
    const { asked, model } = createAnswers();

    const { run, code } = createProject({
      model,
      batch: 5,
      adapter: () => i18next(),
    });

    code(
      "a.ts",
      't("One"); t("{{count}} days", { count }); t("{{count}} bees", { count }); t("Two");',
    );
    await run("add", "uk");
    await run("translate");

    const forms = (text: string) =>
      ["one", "few", "many", "other"].map((form) => `${text}_${form}`);

    // Each piece is asked for twice, as nobody answers.
    expect(asked.map(({ texts }) => texts.map(({ id }) => id))).toEqual([
      ["One", "Two"],
      ["One", "Two"],
      forms("{{count}} bees"),
      forms("{{count}} bees"),
      forms("{{count}} days"),
      forms("{{count}} days"),
    ]);
    expect(asked[2]?.texts[1]).toMatchObject({
      text: "{{count}} bees",
      form: "few",
    });
  });
});

describe("what the model answers", () => {
  test("is taken, and waits for a look", async () => {
    const { model } = createAnswers({
      "Pay {sum} now": "Оплатити {sum}",
      "Hello {name}": "Привіт {name}",
    });

    const { run, code, get } = createProject({ model });

    code("Cart.tsx", CART);
    await run("add", "uk");

    expect(await run("translate")).toEqual({
      code: 0,
      lines: ["uk  2 texts translated, waiting for a look"],
    });
    expect(get("uk")).toEqual({
      "Hello {name}": "Привіт {name}",
      "Pay {sum} now": "Оплатити {sum}",
    });
    expect((await run("check")).lines).toContain(
      "uk  2 of 2 texts, 2 of them wait for a look",
    );

    await run("approve", "uk");

    expect((await run("check")).code).toBe(0);
  });

  test("is refused when it is wrong, and gets another chance with the reasons", async () => {
    const { asked, model } = createAnswers(
      { "Pay {sum} now": "Оплатити {suma}", "Hello {name}": "Привіт {name}" },
      { "Pay {sum} now": "Оплатити {sum}" },
    );

    const { run, code, get } = createProject({ model });

    code("Cart.tsx", CART);
    await run("add", "uk");

    expect(await run("translate")).toEqual({
      code: 0,
      lines: ["uk  2 texts translated, waiting for a look"],
    });
    expect(asked[1]?.texts).toEqual([
      expect.objectContaining({
        id: "Pay {sum} now",
        refused: {
          words: "Оплатити {suma}",
          reasons: ["does not know {suma}", "lost {sum}"],
        },
      }),
    ]);
    expect(get("uk")["Pay {sum} now"]).toBe("Оплатити {sum}");
  });

  test("never gets into a file when it stays wrong, and the command says so", async () => {
    const wrong = { "Pay {sum} now": "Оплатити" };
    const { model } = createAnswers(wrong, wrong);
    const { run, code, get } = createProject({ model });

    code("Cart.tsx", CART);
    await run("add", "uk");

    expect(await run("translate")).toEqual({
      code: 1,
      lines: [
        "uk  nothing new",
        'uk  "Hello {name}"  got no answer',
        'uk  "Pay {sum} now"  "Оплатити"  was refused: lost {sum}',
      ],
    });
    expect(get("uk")).toEqual({ "Hello {name}": "", "Pay {sum} now": "" });
    expect(get("gloss.lock")["Pay {sum} now"]).not.toHaveProperty("review");
  });

  test("may be odd, as a person will look", async () => {
    const text = "{n, plural, one {# day} other {# days}}";

    const { model } = createAnswers({
      [text]: "{n, plural, one {# день} few {# дні} other {# днів}}",
    });

    const { run, code } = createProject({ model });

    code("a.ts", `t("${text}", { n })`);
    await run("add", "uk");

    expect((await run("translate")).code).toBe(0);
  });

  test("is taken or refused with all forms of a number", async () => {
    const good = {
      "{{count}} days_one": "{{count}} день",
      "{{count}} days_few": "{{count}} дні",
      "{{count}} days_many": "{{count}} днів",
      "{{count}} days_other": "{{count}} дня",
    };

    const { asked, model } = createAnswers(
      { ...good, "{{count}} days_few": "{{n}} дні" },
      good,
    );

    const { run, code, get } = createProject({
      model,
      adapter: () => i18next(),
    });

    code("a.ts", 't("{{count}} days", { count })');
    await run("add", "uk");

    expect((await run("translate")).lines).toEqual([
      "uk  4 texts translated, waiting for a look",
    ]);
    expect(asked[1]?.texts).toHaveLength(4);
    expect(get("uk")).toEqual(good);
  });

  test("may be anything, and nothing of it breaks a file", async () => {
    const { run, code, get, configure } = createProject();

    configure({ model: async () => ({ One: 5, Two: " ", Other: "Інше" }) });

    code("a.ts", 't("One"); t("Two"); t("toString")');
    await run("add", "uk");

    expect(await run("translate")).toEqual({
      code: 1,
      lines: [
        "uk  nothing new",
        'uk  "One"  got no answer',
        'uk  "Two"  got no answer',
        'uk  "toString"  got no answer',
      ],
    });
    expect(get("uk")).toEqual({ One: "", Two: "", toString: "" });
  });
});

describe("while the model is thinking", () => {
  test("somebody may write better words, and they stay", async () => {
    const { run, code, get, say, configure } = createProject();

    configure({
      model: async () => {
        say("uk", { One: "Раз", Two: "" });

        return { One: "Один", Two: "Два" };
      },
    });
    code("a.ts", 't("One"); t("Two")');
    await run("add", "uk");

    expect((await run("translate")).lines).toEqual([
      "uk  1 text translated, waiting for a look",
    ]);
    expect(get("uk")).toEqual({ One: "Раз", Two: "Два" });
    expect(get("gloss.lock")).toMatchObject({
      One: { text: "One", at: ["a.ts"] },
      Two: { review: { uk: "Два" } },
    });
    expect(get("gloss.lock")["One"]).not.toHaveProperty("review");
  });

  test("another run may translate another language, and both are marked", async () => {
    const { run, code, get, configure } = createProject();

    configure({
      model: async ({ to }: Task) => {
        if (to === "uk") {
          await run("translate", "de");
        }

        return { One: to === "uk" ? "Один" : "Eins" };
      },
    });
    code("a.ts", 't("One")');
    await run("add", "uk", "de");
    await run("translate", "uk");

    expect(get("de")).toEqual({ One: "Eins" });
    expect(get("gloss.lock")["One"]).toMatchObject({
      review: { uk: "Один", de: "Eins" },
    });
  });

  test("a text may change, or go", async () => {
    const { run, code, get, configure } = createProject({ keys: true });

    configure({
      model: async () => {
        code("a.ts", 't("a", "One more")');
        await run("extract");

        return { a: "Один", b: "Два" };
      },
    });
    code("a.ts", 't("a", "One"); t("b", "Two")');
    await run("add", "uk");
    await run("translate");

    expect(get("uk")).toEqual({ a: "" });
  });

  test("somebody may write one text for all numbers", async () => {
    const { run, code, get, say, configure } = createProject({
      adapter: () => i18next(),
    });

    configure({
      model: async ({ texts }: Task) => {
        say("uk", { "{{count}} days": "Днів: {{count}}" });

        return Object.fromEntries(texts.map(({ id }) => [id, "{{count}} дн."]));
      },
    });
    code("a.ts", 't("{{count}} days", { count })');
    await run("add", "uk");
    await run("translate");

    expect(get("uk")).toEqual({ "{{count}} days": "Днів: {{count}}" });
  });

  test("somebody may write one of the forms, and it stays", async () => {
    const { run, code, get, say, configure } = createProject({
      adapter: () => i18next(),
    });

    const own = { "{{count}} days_one": "{{count}} день" };

    configure({
      model: async ({ texts }: Task) => {
        say("uk", own);

        return Object.fromEntries(texts.map(({ id }) => [id, "{{count}} дн."]));
      },
    });
    code("a.ts", 't("{{count}} days", { count })');
    await run("add", "uk");
    await run("translate");

    expect(get("uk")).toEqual({
      ...own,
      "{{count}} days_few": "{{count}} дн.",
      "{{count}} days_many": "{{count}} дн.",
      "{{count}} days_other": "{{count}} дн.",
    });
  });
});

describe("when it cannot be done", () => {
  test("an answer that nobody can read costs its own texts only", async () => {
    const answers = ["Sorry!", "I cannot.", '{"1": "Два"}'];

    const { run, code, get } = createProject({
      batch: 1,
      model: createModel(async () => answers.shift() ?? ""),
    });

    code("a.ts", 't("One"); t("Two")');
    await run("add", "uk");

    expect(await run("translate")).toEqual({
      code: 1,
      lines: [
        "uk  1 text translated, waiting for a look",
        'uk  "One"  got no answer',
      ],
    });
    expect(get("uk")).toEqual({ One: "", Two: "Два" });
  });

  test("HTML in the words is refused", async () => {
    const { model } = createAnswers({ "It is here": "It&#39;s here" });
    const { run, code } = createProject({ model });

    code("a.ts", 't("It is here")');
    await run("add", "uk");

    expect((await run("translate")).lines).toContain(
      'uk  "It is here"  "It&#39;s here"  was refused: it shows a sign of HTML: &#39;',
    );
  });

  test("what came before is kept", async () => {
    const { run, code, get } = createProject({
      batch: 1,
      model: async ({ texts }) => {
        if (texts[0]?.id === "Two") {
          throw new Error("429 Too many requests");
        }

        return { One: "Один" };
      },
    });

    code("a.ts", 't("One"); t("Two")');
    await run("add", "uk");

    expect(await run("translate")).toEqual({
      code: 2,
      lines: [
        'The model failed for "uk", and what it wrote before is kept: 429 Too many requests',
      ],
    });
    expect(get("uk")).toEqual({ One: "Один", Two: "" });
    expect(get("gloss.lock")["One"]).toHaveProperty("review.uk", "Один");
  });

  test("a model that gives no words back says so", async () => {
    const { run, code, configure } = createProject();

    configure({ model: async () => "Один" });

    code("a.ts", 't("One")');
    await run("add", "uk");

    expect((await run("translate")).lines).toEqual([
      'The model failed for "uk", and what it wrote before is kept: it gave no object with the words back.',
    ]);
  });

  test("nobody pays for texts that are gone", async () => {
    const { asked, model } = createAnswers();
    const { run, code } = createProject({ model });

    code("a.ts", 't("One")');
    await run("add", "uk");
    code("a.ts", 't("Two")');

    expect(await run("translate")).toEqual({
      code: 2,
      lines: ['The code changed. Run "gloss extract" first.'],
    });
    expect(asked).toEqual([]);
  });

  test("without a model, or with a wrong one, it says what is missing", async () => {
    const without = createProject();

    expect(await without.run("translate")).toEqual({
      code: 2,
      lines: [
        'Nobody can translate yet. Give gloss.config.ts a "model", for example with createModel.',
      ],
    });

    without.configure({ batch: 0, model: "gpt", keys: "no" });

    expect((await without.run("translate")).lines).toEqual([
      expect.stringContaining(
        '"model" is a function that translates, and "keys" is true or false, and "batch" is how many texts the model gets at once, such as 100.',
      ),
    ]);
  });

  test("the forms of the source are not translated", async () => {
    const { asked, model } = createAnswers();

    const { run, code } = createProject({
      model,
      adapter: () => i18next(),
    });

    code("a.ts", 't("{{count}} days", { count })');
    await run("add", "en");

    expect(await run("translate")).toEqual({ code: 0, lines: [""] });
    expect(asked).toEqual([]);
  });
});
