import { hardTexts } from "@priemskiyyy/gloss/tools";
import type { Random } from "src/types/Random";
import type { Shape } from "src/types/Shape";
import type { ValueKind } from "src/types/ValueKind";
import { listTags } from "src/utils/internal/listTags";

const NUMBERS: [number, ...number[]] = [
  0,
  1,
  -1,
  2,
  5,
  21,
  0.1,
  1e21,
  1e-7,
  9_007_199_254_740_991,
  -0,
  Infinity,
];

const MOMENTS: [number, ...number[]] = [
  0, -1, 1_767_225_599_999, 253_402_300_799_999, -62_198_755_200_000,
];

/** Values that nobody expected, for everything that a text needs. An empty one comes too, and a word that a `select` does not know. */
export const pickValues = (
  shape: Shape,
  random: Random,
): { [name: string]: unknown } => {
  const pickText = () => random.pick(hardTexts);

  const make: { [Kind in ValueKind]: (name: string) => unknown } = {
    text: pickText,
    list: () => Array.from({ length: random.below(4) }, pickText),
    // The one that no `select` knows is what a new server sends to an old app.
    choice: (name) => random.pick(["nobody", ...new Set(shape.arms.get(name))]),
    moment: () => new Date(random.pick(MOMENTS)),
    number: () => random.pick(NUMBERS),
  };

  return {
    ...listTags(shape),
    ...Object.fromEntries(
      [...shape.values].map(([name, kind]) => [name, make[kind](name)]),
    ),
  };
};
