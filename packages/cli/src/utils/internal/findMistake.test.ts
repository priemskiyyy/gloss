import { findMistake } from "src/utils/internal/findMistake";
import ts from "typescript";
import { expect, test } from "vitest";

const parse = (code: string) =>
  ts.createSourceFile("a.ts", code, ts.ScriptTarget.Latest);

test("gives the first mistake, and where it is", () => {
  expect(findMistake(parse('t("One'))).toEqual({
    position: 6,
    said: "Unterminated string literal.",
  });
  expect(findMistake(parse('t("One")'))).toBe(undefined);
});

// `parseDiagnostics` is not in the types of TypeScript. When a new version drops it, this test still passes, and the one above fails.
test("a file that nobody parsed has none", () => {
  const { factory, NodeFlags, SyntaxKind } = ts;

  const file = factory.createSourceFile(
    [],
    factory.createToken(SyntaxKind.EndOfFileToken),
    NodeFlags.None,
  );

  expect(findMistake(file)).toBe(undefined);
});
