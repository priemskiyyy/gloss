import { createRandom } from "src/utils/createRandom";
import { expect, test } from "vitest";

const throwDice = (seed: string, times: number) => {
  const { below } = createRandom(seed);

  return Array.from({ length: times }, () => below(6));
};

test("the same seed brings the same numbers, and another one brings others", () => {
  expect(throwDice("a", 20)).toEqual(throwDice("a", 20));
  expect(throwDice("a", 20)).not.toEqual(throwDice("b", 20));
  expect(throwDice("", 20)).not.toEqual(throwDice("a", 20));
});

test("every side of a die comes about as often", () => {
  const thrown = throwDice("gloss", 60_000);

  for (const side of [0, 1, 2, 3, 4, 5]) {
    const { length } = thrown.filter((one) => one === side);

    expect(Math.abs(length - 10_000)).toBeLessThan(500);
  }

  expect(new Set(thrown).size).toBe(6);
});

test("picks one of these", () => {
  const { pick } = createRandom("gloss");
  const picked = Array.from({ length: 50 }, () => pick(["uk", "de"]));

  expect(new Set(picked)).toEqual(new Set(["uk", "de"]));
});
