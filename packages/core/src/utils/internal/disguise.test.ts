import type { WordNode } from "src/types/internal/WordNode";
import { disguise } from "src/utils/internal/disguise";
import { expect, test } from "vitest";

const words = (text: string): WordNode => ({ kind: "words", text });

const nodes: WordNode[] = [
  words("Read "),
  { kind: "tag", name: "b", nodes: [words("it")] },
  { kind: "value", text: "Ada" },
];

test("long: longer, in brackets, and values and tags stay as they are", () => {
  expect(disguise(nodes, "long")).toEqual([
    words("["),
    words("Ŕéåð "),
    { kind: "tag", name: "b", nodes: [words("îţ")] },
    { kind: "value", text: "Ada" },
    words("~~~~]"),
  ]);
});

test("mirrored: from right to left, and a value is not turned around", () => {
  expect(disguise(nodes, "mirrored")).toEqual([
    words("\u202ERead \u202C"),
    { kind: "tag", name: "b", nodes: [words("\u202Eit\u202C")] },
    { kind: "value", text: "Ada" },
  ]);
});
