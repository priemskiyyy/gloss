import type { Sign } from "src/types/internal/Sign";
import { names } from "src/utils/internal/names";
import { describe, expect, test } from "vitest";

const SIGNS = {
  " ": true,
  "\n": true,
  "\t": true,
  "\r": true,
  "\u00A0": true,
  "!": true,
  '"': true,
  "#": true,
  $: true,
  "%": true,
  "&": true,
  "'": true,
  "(": true,
  ")": true,
  "*": true,
  "+": true,
  ",": true,
  "/": true,
  ":": true,
  ";": true,
  "<": true,
  "=": true,
  ">": true,
  "?": true,
  "@": true,
  "[": true,
  "\\": true,
  "]": true,
  "^": true,
  "`": true,
  "{": true,
  "|": true,
  "}": true,
  "~": true,
} satisfies { [Name in Sign]: true };

// The spaces, and everything that an English keyboard writes, from the space to the tilde.
const TYPED = [
  "\t",
  "\n",
  "\r",
  "\u00A0",
  ...Array.from({ length: 95 }, (_, index) => String.fromCharCode(32 + index)),
];

const isWhole = (pattern: string, name: string) =>
  new RegExp(`^${pattern}$`).test(name);

describe("a name while the app runs", () => {
  test("ends where one in the types does", () => {
    const refused = TYPED.filter((sign) => !isWhole(names.value, `a${sign}b`));

    expect(new Set(refused)).toEqual(new Set(Object.keys(SIGNS)));
  });

  test("a tag has no dot either", () => {
    const refused = TYPED.filter((sign) => !isWhole(names.tag, `a${sign}b`));

    expect(new Set(refused)).toEqual(new Set([...Object.keys(SIGNS), "."]));
  });

  test("may be in any alphabet", () => {
    expect(isWhole(names.value, "ціна")).toBe(true);
    expect(isWhole(names.tag, "リンク")).toBe(true);
  });
});
