import { showsCode } from "src/utils/internal/showsCode";
import { expect, test } from "vitest";

const tags = new Set(["b"]);

test.each([
  ["Далі -> умови", {}, false],
  ["<- Назад", {}, false],
  ["Ada <-1 днів", { count: -1 }, true],
  ["Ada <b> днів", { name: "Ada" }, true],
  ["Ada <b> днів", { name: "Ada <b>" }, false],
])("%s", (words, values, isSeen) => {
  expect(showsCode(words, { values, tags })).toBe(isSeen);
});

test("without tags a sign is a word", () => {
  expect(showsCode("3 < 5", { values: {}, tags: new Set() })).toBe(false);
});
