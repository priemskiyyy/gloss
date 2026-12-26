import { unwrap } from "src/utils/internal/unwrap";
import ts from "typescript";

/**
 * Every text that this may be, or `undefined` when nobody can tell before the app runs.
 *
 * `"a" + "b"` is a plain text too, and `isOpen ? "Open" : "Closed"` is two of them.
 */
export const readStrings = (
  given: ts.Expression | undefined,
): string[] | undefined => {
  if (given === undefined) {
    return undefined;
  }

  const node = unwrap(given);

  if (ts.isStringLiteralLike(node)) {
    return [node.text];
  }

  if (ts.isConditionalExpression(node)) {
    const [yes, no] = [readStrings(node.whenTrue), readStrings(node.whenFalse)];

    if (yes === undefined || no === undefined) {
      return undefined;
    }

    return [...yes, ...no];
  }

  if (
    ts.isBinaryExpression(node) &&
    node.operatorToken.kind === ts.SyntaxKind.PlusToken
  ) {
    const [left, right] = [readStrings(node.left), readStrings(node.right)];

    if (left === undefined || right === undefined) {
      return undefined;
    }

    return right.flatMap((end) => left.map((start) => start + end));
  }

  return undefined;
};
