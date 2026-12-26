import { address } from "src/utils/address";
import { browser } from "src/utils/browser";
import { phone } from "src/utils/phone";
import { afterEach, expect, test, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
});

test("the browser says its languages, and a server says nothing", () => {
  vi.stubGlobal("navigator", { languages: ["uk-UA", "en"] });
  expect(browser()()).toEqual(["uk-UA", "en"]);

  vi.stubGlobal("navigator", undefined);
  expect(browser()()).toBe(null);
});

test("the address says it for a link in an email", () => {
  vi.stubGlobal("location", { search: "?language=uk&l=de" });
  expect(address()()).toBe("uk");
  expect(address("l")()).toBe("de");
  expect(address("none")()).toBe(null);

  vi.stubGlobal("location", undefined);
  expect(address()()).toBe(null);
});

test("the phone says its languages, the first one first", () => {
  const getLocales = () => [{ languageTag: "uk-UA" }, { languageTag: "en-GB" }];

  expect(phone(getLocales)()).toEqual(["uk-UA", "en-GB"]);
});
