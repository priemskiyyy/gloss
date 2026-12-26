import type { Tag } from "src/types/internal/Tag";
import type { Voice } from "src/types/internal/Voice";
import type { WordNode } from "src/types/internal/WordNode";

/** Puts the pieces together, and lets the app say how each of its tags looks. A tag that nobody knows is only its words. */
export const joinNodes = <Node>(
  nodes: WordNode[],
  options: {
    tags: Map<string, Tag<Node>>;
    voice: Voice<Node>;
    /** Hears of a tag that gave nothing to show. */
    onWrong: (name: string) => void;
  },
): Node | string => {
  const { tags, voice, onWrong } = options;

  const toPart = (node: WordNode) => {
    if (node.kind !== "tag") {
      return node.text;
    }

    const inside = joinNodes(node.nodes, options);
    const tag = tags.get(node.name);

    if (tag === undefined) {
      return inside;
    }

    const shown = tag(inside);

    if (!voice.canShow(shown)) {
      onWrong(node.name);

      return inside;
    }

    return shown;
  };

  return voice.join(nodes.map(toPart));
};
