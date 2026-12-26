import type { WordNode } from "src/types/internal/WordNode";

/** What people read, from the first piece to the last. The tags are left out. */
export const listWords = (nodes: WordNode[]): string[] =>
  nodes.flatMap((node) => {
    if (node.kind === "tag") {
      return listWords(node.nodes);
    }

    return [node.text];
  });
