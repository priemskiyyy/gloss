import { createMessageId } from "@priemskiyyy/gloss/tools";
import type { Call } from "src/types/Call";
import { findMistake } from "src/utils/internal/findMistake";
import { readNotes } from "src/utils/internal/readNotes";
import { readStrings } from "src/utils/internal/readStrings";
import { unwrap } from "src/utils/internal/unwrap";
import ts from "typescript";

// Most files have no text, and need not be parsed. After a `t` that is called comes one of these signs, an `as` or a `satisfies`.
const HINT = /\bt\s*(?:[(<.?!)]|as\b|satisfies\b)/;

const isT = (given: ts.Expression) => {
  const node = unwrap(given);

  return (
    (ts.isIdentifier(node) && node.text === "t") ||
    (ts.isPropertyAccessExpression(node) && node.name.text === "t")
  );
};

const isMeant = (given: ts.Expression) => {
  const node = unwrap(given);

  return (
    ts.isPropertyAccessExpression(node) &&
    node.name.text === "as" &&
    isT(node.expression)
  );
};

const readTexts = (
  { expression, arguments: given }: ts.CallExpression,
  { hasKeys }: { hasKeys: boolean },
) => {
  const [first, second] = given;

  if (!hasKeys && !isMeant(expression)) {
    return (
      readStrings(first)?.map((text) => ({
        id: createMessageId(text),
        text,
      })) ?? null
    );
  }

  const [name, ...others] = readStrings(first) ?? [];
  const texts = readStrings(second);

  if (name === undefined || others.length > 0 || texts === undefined) {
    return null;
  }

  return texts.map((text) => ({
    id: hasKeys ? name : createMessageId(text, name),
    text,
  }));
};

/** Every `t(…)`, `t.as(…)` and `gloss.t(…)` in a file, from the first to the last. It throws when the file has a mistake, as texts after it would be lost. */
export const readCalls = (
  code: string,
  { file, hasKeys }: { file: string; hasKeys: boolean },
): Call[] => {
  if (!HINT.test(code)) {
    return [];
  }

  const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true);
  const nodes: ts.CallExpression[] = [];

  const getLine = (position: number) =>
    source.getLineAndCharacterOfPosition(position).line + 1;

  const mistake = findMistake(source);

  if (mistake !== undefined) {
    throw new Error(
      `${file}:${getLine(mistake.position)} has a mistake, so nobody knows which texts are in it: ${mistake.said}`,
    );
  }

  const visit = (node: ts.Node) => {
    if (
      ts.isCallExpression(node) &&
      node.arguments.length > 0 &&
      // A key says what a text means, so there is no `t.as` next to keys.
      (isT(node.expression) || (!hasKeys && isMeant(node.expression)))
    ) {
      nodes.push(node);
    }

    ts.forEachChild(node, visit);
  };

  visit(source);

  const lines = nodes.map((node) => getLine(node.getStart()));

  // A note stands on the line of its text, or somewhere above it: a button may begin a few lines before its words.
  const notes = new Map(
    [...readNotes(code)].map(([line, note]) => [
      lines.find((one) => one >= line),
      note,
    ]),
  );

  return nodes.map((node) => {
    const line = getLine(node.getStart());

    return {
      node,
      line,
      note: notes.get(line) ?? null,
      texts: readTexts(node, { hasKeys }),
    };
  });
};
