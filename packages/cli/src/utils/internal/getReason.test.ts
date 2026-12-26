import { getReason } from "src/utils/internal/getReason";
import { expect, test } from "vitest";

test("the first line, without the drawing below it", () => {
  expect(getReason(new Error("Invalid at col 3:\n\n  {n\n    ^"))).toBe(
    "Invalid at col 3",
  );
  expect(getReason("tired")).toBe("tired");
});
