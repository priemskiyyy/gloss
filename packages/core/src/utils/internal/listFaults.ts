import type { WordNode } from "src/types/internal/WordNode";
import { isBlank } from "src/utils/common/isBlank";

// "<-1" is a piece of a tag before a number.
const ARROW = /[-=]>|<-(?!\d)/g;

// Language models write "it&#39;s", and nobody turns it back. "R&D;" is a word.
const ENTITY = /&[#a-z]\w+;/gi;

/** The signs of a kind that stand in the words, and not in a value. In an order of their own, as a translation may turn a sentence around. */
const listSigns = (nodes: WordNode[], sign: RegExp): string[] =>
  nodes
    .flatMap((node) => {
      if (node.kind === "tag") {
        return listSigns(node.nodes, sign);
      }

      const own = node.kind === "words" ? node.text : "";

      return own.replaceAll(ARROW, "").match(sign) ?? [];
    })
    .sort();

const areBlank = (nodes: WordNode[], known: Set<string>): boolean =>
  nodes.every((node) => {
    if (node.kind === "tag") {
      // What the app does with a tag may be a picture.
      return !known.has(node.name) && areBlank(node.nodes, known);
    }

    return isBlank(node.text);
  });

const listBlankTags = (nodes: WordNode[], known: Set<string>): string[] =>
  nodes.flatMap((node) => {
    if (node.kind !== "tag") {
      return [];
    }

    const inside = listBlankTags(node.nodes, known);

    if (known.has(node.name) && areBlank(node.nodes, known)) {
      return [node.name, ...inside];
    }

    return inside;
  });

/** What nobody should see in these words, said for whoever reads the error. The same signs in the source are there on purpose, so they are named. `known` are the tags that the app knows. */
export const listFaults = (
  { nodes, isWhole }: { nodes: WordNode[]; isWhole: boolean },
  known: Set<string>,
) => {
  const faults = listBlankTags(nodes, known).map(
    (name) => `nothing stands in <${name}>`,
  );

  const tellSigns = (what: string, sign: RegExp) => {
    const signs = listSigns(nodes, sign);

    if (signs.length > 0) {
      faults.push(`it shows ${what}: ${signs.join(" ")}`);
    }
  };

  // Where a text has tags, a sign that belongs to none is what is left of one. Elsewhere it may be a word, unless it closes something.
  const piece = known.size === 0 ? /<\/|\/>/g : /[<>]/g;

  tellSigns("a brace", /[{}]/g);
  tellSigns("a piece of a tag", piece);
  tellSigns("a sign of HTML", ENTITY);

  if (!isWhole) {
    faults.push("a tag does not begin or does not end");
  }

  if (areBlank(nodes, known)) {
    faults.push("it is empty");
  }

  return faults;
};
