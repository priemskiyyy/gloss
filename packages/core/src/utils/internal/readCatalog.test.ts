import { readCatalog } from "src/utils/internal/readCatalog";
import { describe, expect, test } from "vitest";

describe("readCatalog", () => {
  test("a module is opened, and what has no words is not translated", () => {
    const file = { default: { a: "A", b: "", c: "  ", d: null, e: 5 } };

    expect(readCatalog(file)).toEqual({ a: "A" });
    expect(readCatalog({ default: file })).toEqual({ a: "A" });
  });

  test("groups in a file are the keys with dots in them", () => {
    expect(
      readCatalog({ Cart: { title: "Кошик", old: { hint: "", a: "А" } } }),
    ).toEqual({ "Cart.title": "Кошик", "Cart.old.a": "А" });
  });

  test("a file that nobody translated yet is one, and an answer of a server is none", () => {
    expect(readCatalog({})).toEqual({});
    expect(readCatalog({ Open: "" })).toEqual({});
    expect(() => readCatalog({ statusCode: 404 })).toThrow("no object");
    expect(() => readCatalog({ error: { code: 5 } })).toThrow("no object");
  });

  test("a text may be called default", () => {
    expect(readCatalog({ default: "Standard" })).toEqual({
      default: "Standard",
    });
  });

  test.each([null, undefined, "<!doctype html>", 5, ["a"], { default: ["a"] }])(
    "%j holds no texts",
    (file) => {
      expect(() => readCatalog(file)).toThrow("no object with texts");
    },
  );
});
