import ts from "typescript";

/** What stands in parentheses, or in front of an `!`, an `as` or a `satisfies`. */
export const unwrap = (node: ts.Expression): ts.Expression => {
  if (
    ts.isParenthesizedExpression(node) ||
    ts.isNonNullExpression(node) ||
    ts.isAsExpression(node) ||
    ts.isSatisfiesExpression(node)
  ) {
    return unwrap(node.expression);
  }

  return node;
};
