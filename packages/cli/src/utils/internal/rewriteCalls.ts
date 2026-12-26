import type { Call } from "src/types/Call";
import type { Unkeyed } from "src/types/Unkeyed";

/** Takes the key out of each call, and leaves everything else as somebody wrote it. */
export const rewriteCalls = (
  code: string,
  { calls, byKey }: { calls: Call[]; byKey: Map<string, Unkeyed> },
) => {
  const changes = calls.flatMap(({ node, texts }) => {
    const [key, text] = node.arguments;
    const known = byKey.get(texts?.[0]?.id ?? "");

    if (!key || !text || !known) {
      return [];
    }

    if (known.meaning !== null) {
      return [
        {
          start: node.expression.getEnd(),
          end: (node.questionDotToken ?? node.expression).getEnd(),
          words: `${node.questionDotToken?.getText() ?? "."}as`,
        },
        {
          start: key.getStart(),
          end: key.getEnd(),
          words: JSON.stringify(known.meaning),
        },
      ];
    }

    const between = code.slice(text.getFullStart(), text.getStart());

    return [
      {
        start: key.getStart(),
        end: text.getStart(),
        words: between.trim() === "" ? "" : between.trimStart(),
      },
    ];
  });

  // From the end, so that the places before stay where they are.
  return changes
    .toSorted((one, other) => other.start - one.start)
    .reduce(
      (words, { start, end, words: own }) =>
        words.slice(0, start) + own + words.slice(end),
      code,
    );
};
