import { nameLanguage } from "src/utils/nameLanguage";
import { expect, test } from "vitest";

test.each([
  ["uk", "en", "Ukrainian"],
  ["uk", "uk", "Українська"],
  ["pt-BR", "en", "Portuguese (Brazil)"],
  ["en", "uk", "Англійська"],
  ["xx", "en", "xx"],
])("%s in %s is %s", (id, inside, name) => {
  expect(nameLanguage(id, inside)).toBe(name);
});
