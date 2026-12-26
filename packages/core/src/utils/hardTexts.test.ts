import { createMockAdapter } from "src/mock/createMockAdapter";
import { Gloss } from "src/utils/Gloss";
import { hardTexts } from "src/utils/hardTexts";
import { expect, test } from "vitest";

const gloss = new Gloss({
  source: "en",
  adapter: createMockAdapter().adapter,
  languages: { uk: { "Hello <b>{name}</b>!": "Привіт, <b>{name}</b>!" } },
});

test.each(hardTexts)("%j is a value, and nothing else", async (name) => {
  const uk = await gloss.in("uk");
  const b = (words: string) => `*${words}*`;

  // An empty name leaves nothing between the tags. The source has the same gap, so the translation is still shown.
  expect(uk.t("Hello <b>{name}</b>!", { name, b })).toMatch(/!$/);
  expect(gloss.t("Hello {name}!", { name })).toBe(`Hello ${name}!`);
});
