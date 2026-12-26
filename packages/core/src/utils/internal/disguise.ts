import type { WordNode } from "src/types/internal/WordNode";
import type { Pseudo } from "src/types/Pseudo";
import { listWords } from "src/utils/internal/listWords";

const LETTERS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
const ACCENTS = "åƀçðéƒĝĥîĵķļɱñöþǫŕšţûṽŵẋýžÅƁÇÐÉƑĜĤÎĴĶĻṀÑÖÞǪŔŠŢÛṼŴẊÝŽ";

const accents = new Map(
  Array.from(LETTERS, (letter, index) => [letter, ACCENTS.charAt(index)]),
);

const overWords = (
  nodes: WordNode[],
  change: (text: string) => string,
): WordNode[] =>
  nodes.map((node) => {
    if (node.kind === "tag") {
      return { ...node, nodes: overWords(node.nodes, change) };
    }

    return {
      ...node,
      text: node.kind === "words" ? change(node.text) : node.text,
    };
  });

/** Makes a language for testing out of words. Values and tags stay as they are. */
export const disguise = (nodes: WordNode[], pseudo: Pseudo): WordNode[] => {
  if (pseudo === "mirrored") {
    return overWords(nodes, (text) => `\u202E${text}\u202C`);
  }

  // Two fifths longer, as German often is. A bracket that is missing was cut off.
  const { length } = listWords(nodes).join("");
  const more = "~".repeat(Math.ceil(length * 0.4));

  return [
    { kind: "words", text: "[" },
    ...overWords(nodes, (text) =>
      Array.from(text, (letter) => accents.get(letter) ?? letter).join(""),
    ),
    { kind: "words", text: `${more}]` },
  ];
};
