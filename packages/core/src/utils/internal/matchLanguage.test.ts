import type { Wanted } from "src/types/Wanted";
import { matchLanguage } from "src/utils/internal/matchLanguage";
import { describe, expect, test } from "vitest";

const match = (wanted: Wanted, ...ids: string[]) => matchLanguage(wanted, ids);

describe("matchLanguage", () => {
  test("takes one language, a list, or a header", () => {
    expect(match("uk", "en", "uk")).toBe("uk");
    expect(match(["fr", "uk"], "en", "uk")).toBe("uk");
    expect(match(new Set(["uk"]), "en", "uk")).toBe("uk");
    expect(match("uk-UA,uk;q=0.9,en;q=0.8", "en", "uk")).toBe("uk");
    expect(match("en;q=0.3, uk;q=0.9", "en", "uk")).toBe("uk");
    expect(match("en;q=0.9, uk", "en", "uk")).toBe("uk");
    expect(match("fr;q=0.4,pt-PT;Q=0.9", "en", "pt-BR", "fr")).toBe("pt-BR");
  });

  test.each([null, undefined, "", "*", "ja", "uk;q=0", [], ["", "-", "_"]])(
    "%j is none of them",
    (wanted) => {
      expect(match(wanted, "en", "uk")).toBe(null);
    },
  );

  test("a header that somebody made up costs no time", () => {
    const began = performance.now();

    expect(match("-".repeat(16_000), "en", "uk")).toBe(null);
    expect(match("uk-".repeat(5_000), "en", "uk")).toBe(null);
    expect(match(`${"a-".repeat(8_000)}, uk`, "en", "uk")).toBe("uk");
    expect(performance.now() - began).toBeLessThan(200);
  });

  test("the exact one wins, then a shorter one, then a neighbour", () => {
    expect(match("de-AT", "de", "de-CH", "de-AT")).toBe("de-AT");
    expect(match("de-AT", "de-CH", "de")).toBe("de");
    expect(match("de-AT", "en", "de-CH")).toBe("de-CH");
    expect(match("DE-at", "de-AT")).toBe("de-AT");
    expect(match("pt_BR", "pt", "pt-BR")).toBe("pt-BR");
  });

  test("Chinese is written in two ways, and the region says in which", () => {
    const both = ["zh-Hans", "zh-Hant"];

    expect(match("zh-TW", ...both)).toBe("zh-Hant");
    expect(match("zh-HK", ...both)).toBe("zh-Hant");
    expect(match("zh-Hant-TW", ...both)).toBe("zh-Hant");
    expect(match("zh-CN", ...both)).toBe("zh-Hans");
    expect(match("zh", ...both)).toBe("zh-Hans");
    expect(match("zh-TW", "zh", "zh-Hant")).toBe("zh-Hant");
    expect(match("zh-TW", "en", "zh")).toBe("zh");
    expect(match("zh-Hans-HK", "zh-TW", "zh-CN")).toBe("zh-CN");
  });

  test("another script is the last choice", () => {
    expect(match("sr-Latn", "sr", "sr-Latn-RS")).toBe("sr-Latn-RS");
    expect(match("sr-Latn", "en", "sr")).toBe("sr");
  });

  test.each([
    ["nb-NO", "no"],
    ["no", "nb"],
    ["iw", "he"],
    ["in-ID", "id"],
    ["ji", "yi"],
    ["tl", "fil"],
  ])("%s is %s", (wanted, id) => {
    expect(match(wanted, "en", id)).toBe(id);
  });
});
