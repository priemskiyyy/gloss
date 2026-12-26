import { createMockAdapter } from "src/mock/createMockAdapter";
import { createSayer } from "src/utils/createSayer";
import { expect, test } from "vitest";

const TEXT = "Read the <link>terms</link>,<br/> {name}";
const WORDS = "Прочитайте <link>умови</link>,<br/> {name}";
const SIGNS = ["<", ">", "/", "</", "/>", "<link", "br>"];

const NAME = "<b> > </link";

const show = async (words: string) => {
  const say = await createSayer({
    adapter: createMockAdapter().adapter,
    source: "en",
    language: "uk",
    catalogs: { uk: { [TEXT]: words } },
  });

  const keep = (inside: string) => inside;

  return say({ id: TEXT, text: TEXT }, { link: keep, br: keep, name: NAME });
};

/** A translation that was cut, lost a piece, or got a sign too much, at every place that it has. */
const damaged = Array.from(WORDS).flatMap((_, place) => {
  const before = WORDS.slice(0, place);
  const after = WORDS.slice(place);

  return [
    before,
    after,
    ...[1, 2, 3, 4, 5].map((length) => before + after.slice(length)),
    ...SIGNS.map((sign) => before + sign + after),
  ];
});

test("a tag that was cut into pieces is never seen, wherever the cut is", async () => {
  const seen = await Promise.all(
    damaged.map(async (words) => ({ words, shown: await show(words) })),
  );

  const leaks = seen.filter(({ shown }) => {
    const own = shown.words.replaceAll(NAME, "");

    return /[<>]|link|br/.test(own) || shown.words.trim() === "";
  });

  expect(leaks).toEqual([]);
  // Or the test would show nothing but the source.
  expect(
    seen.filter(({ shown }) => shown.words.startsWith("Проч")).length,
  ).toBeGreaterThan(40);
});

test("an arrow is an arrow, and a sign that the text shows too is meant", async () => {
  expect((await show("Далі -> <link>умови</link>")).words).toBe(
    "Далі -> умови",
  );

  const say = await createSayer({
    adapter: createMockAdapter().adapter,
    source: "en",
    language: "uk",
    catalogs: { uk: { "<b>2</b> < 3": "<b>два</b> < 3" } },
  });

  expect(
    say(
      { id: "<b>2</b> < 3", text: "<b>2</b> < 3" },
      { b: (words: string) => words },
    ),
  ).toEqual({ words: "два < 3", told: [] });
});

test("a piece of a tag before a number below zero is no arrow", async () => {
  const text = "<b>{name}</b>, {count} days";

  const say = await createSayer({
    adapter: createMockAdapter().adapter,
    source: "en",
    language: "uk",
    catalogs: { uk: { [text]: "{name} <{count} днів" } },
  });

  const { words } = say(
    { id: text, text },
    { b: (inside: string) => inside, name: "Ada", count: -1 },
  );

  expect(words).toBe("Ada, -1 days");
});

test("without tags a sign is a word, unless it closes something", async () => {
  const say = await createSayer({
    adapter: createMockAdapter().adapter,
    source: "en",
    language: "uk",
    catalogs: { uk: { a: "Меню > Мова, 3 < 5", b: "Мова</", c: "/>Мова" } },
  });

  expect(
    ["a", "b", "c"].map((id) => say({ id, text: "Language" }, {}).words),
  ).toEqual(["Меню > Мова, 3 < 5", "Language", "Language"]);
});
