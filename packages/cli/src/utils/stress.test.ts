import type { Adapter } from "@priemskiyyy/gloss";
import { i18next } from "@priemskiyyy/gloss-i18next";
import { lingui } from "@priemskiyyy/gloss-lingui";
import { createProject } from "src/utils/createProject.fixture";
import { describe, expect, test } from "vitest";

const CART = `
t("Pay {sum} now", { sum });
t("Read the <link>terms</link>", { link });
t("{count, plural, one {# day} other {# days}} since {at, date}", { count, at });
t("{role, select, admin {All} other {Some}} of {what}", { role, what });
t("Write '{name}' here");
t("{who}", { who });`;

const UKRAINIAN = {
  "Pay {sum} now": "Сплатити {sum}",
  "Read the <link>terms</link>": "Прочитайте <link>умови</link>",
  "{count, plural, one {# day} other {# days}} since {at, date}":
    "{count, plural, one {# день} few {# дні} many {# днів} other {# дня}} з {at, date}",
  "{role, select, admin {All} other {Some}} of {what}":
    "{role, select, admin {Усе} other {Дещо}} з {what}",
  "Write '{name}' here": "Пишіть '{name}' тут",
  "{who}": "{who}",
};

const createCart = async (adapter?: () => Adapter) => {
  const project = createProject(adapter && { adapter });

  project.code("Cart.tsx", CART);
  await project.run("add", "uk");
  project.say("uk", UKRAINIAN);

  return project;
};

/** Lingui, but with something wrong in what it says. */
const spoil = (change: (words: string) => string) => (): Adapter => {
  const adapter = lingui();

  return {
    ...adapter,
    open: (options) => {
      const session = adapter.open(options);

      return {
        ...session,
        format: (...given) => change(session.format(...given)),
      };
    },
  };
};

describe("an app that is fine", () => {
  test("shows no code, whatever people type and translators break", async () => {
    const { run } = await createCart();
    const { code, lines } = await run("stress", "--times", "200");

    expect(lines).toEqual([
      expect.stringMatching(
        /^6 texts, said 4,800 times in \d+\.\d s, with the seed "gloss"\.$/,
      ),
      expect.stringMatching(
        /^[\d,]+ times the words were too broken, and the source stood in\.$/,
      ),
      "Nobody saw code or an empty place.",
    ]);
    expect(code).toBe(0);
  });

  test("the same seed brings the same stress, and another one does not", async () => {
    const { run } = await createCart();

    const readReport = async (seed: string) => {
      const { lines } = await run("stress", "uk", "--seed", seed, "--json");

      return lines.filter((line) => !line.includes('"took"'));
    };

    const first = await readReport("a");

    expect(first).toEqual(
      expect.arrayContaining([
        '  "seed": "a",',
        '  "times": 10,',
        '  "said": 120,',
      ]),
    );
    expect(await readReport("a")).toEqual(first);
    expect((await readReport("b")).slice(1)).not.toEqual(first.slice(1));
  });
});

test("a translation is broken on purpose, and the source stands in", async () => {
  const { run, code, say } = createProject();

  code("a.ts", 't("Pay {sum} now", { sum })');
  await run("add", "uk");
  say("uk", { "Pay {sum} now": "Сплатити {sum}" });

  const { lines } = await run("stress", "uk", "--times", "50");

  expect(lines[1]).toMatch(/^[1-9]\d* times the words were too broken/);
});

test("the language of the code is said too, also when it is the only one", async () => {
  const { run, code } = createProject();

  code("a.ts", 't("One"); t("Broken {name", { name })');
  await run("extract");

  expect((await run("stress")).lines[0]).toContain("2 texts, said 40 times");
});

test("the forms of i18next are broken one by one", async () => {
  const { run, code, say } = createProject({ adapter: () => i18next() });

  code(
    "a.ts",
    't("{{count}} <b>days</b> for {{who}}", { count, b, who }); t("With {{names, list}}", { names })',
  );
  await run("add", "uk", "en");
  say("en", {
    "{{count}} <b>days</b> for {{who}}_one": "{{count}} <b>day</b> for {{who}}",
  });
  say("uk", {
    "{{count}} <b>days</b> for {{who}}_one":
      "{{count}} <b>день</b> для {{who}}",
    "{{count}} <b>days</b> for {{who}}_few": "{{count}} <b>дні</b> для {{who}}",
    "{{count}} <b>days</b> for {{who}}_many":
      "{{count}} <b>днів</b> для {{who}}",
    "{{count}} <b>days</b> for {{who}}_other":
      "{{count}} <b>дня</b> для {{who}}",
  });

  expect(await run("stress", "--times", "300")).toMatchObject({ code: 0 });
});

describe("an app that is not", () => {
  test("is told what somebody saw, and with which values", async () => {
    const { run } = await createCart(
      spoil((words) => words.replace("O'Brien", "undefined")),
    );

    const { code, lines } = await run("stress", "--times", "30");

    expect(code).toBe(1);
    expect(lines).toContainEqual(
      expect.stringMatching(
        /^uk {2}"Pay \{sum\} now" {2}"Сплатити \{sum\}" {2}with \{ sum: "O'Brien" \} shows code: "Сплатити undefined"$/,
      ),
    );
    expect(lines.at(-1)).toMatch(
      /^\d+ times somebody saw what nobody should\. The first 20 are above, and --json has all\.$/,
    );
    expect(lines).toHaveLength(23);
  });

  test("shows nothing at all", async () => {
    const silent = await createCart(spoil(() => ""));
    const { lines } = await silent.run("stress", "--times", "1");

    expect(lines[4]).toBe(
      `en  "Write '{name}' here"  with {} shows nothing: ""`,
    );
  });
});

describe("what somebody types", () => {
  test("a number of rounds, and nothing else", async () => {
    const { run } = createProject();

    expect((await run("stress", "--times", "0")).lines[0]).toBe(
      '"--times" is how many rounds, such as 10, and not "0".',
    );
    expect((await run("check", "--seed", "a")).lines[0]).toBe(
      '"--times" and "--seed" are only for "gloss stress".',
    );
    expect((await run("stress", "fr")).lines[0]).toContain(
      'There is no file for "fr".',
    );
  });
});
