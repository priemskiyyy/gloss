import { readShape } from "src/utils/internal/readShape";
import { expect, test } from "vitest";

test.each(["{{", "{{name,", "$t(", "<b"])(
  "a long row of spaces after %s holds nobody up",
  (start) => {
    const from = performance.now();

    readShape(`${start}${" ".repeat(3_000)}`, "i18next");

    expect(performance.now() - from).toBeLessThan(500);
  },
);
