import { readCalls } from "src/utils/internal/readCalls";
import { rewriteCalls } from "src/utils/internal/rewriteCalls";
import { expect, test } from "vitest";

test("a call that may not happen gets its meaning in the right place", () => {
  const code = 't?.("a", "Open"); t!("a", "Open"); t<"Open">("a", "Open")';

  expect(
    rewriteCalls(code, {
      calls: readCalls(code, { file: "a.ts", hasKeys: true }),
      byKey: new Map([
        [
          "a",
          { id: "Open [verb]", text: "Open", meaning: "verb", keys: ["a"] },
        ],
      ]),
    }),
  ).toBe(
    't?.as("verb", "Open"); t!.as("verb", "Open"); t.as<"Open">("verb", "Open")',
  );
});

test("a call that nobody told about stays as it is", () => {
  const code = 't("a", "One"); t("b", "Two"); t(key, "Three")';

  expect(
    rewriteCalls(code, {
      calls: readCalls(code, { file: "a.ts", hasKeys: true }),
      byKey: new Map([
        ["b", { id: "Two", text: "Two", meaning: null, keys: ["b"] }],
      ]),
    }),
  ).toBe('t("a", "One"); t("Two"); t(key, "Three")');
});
