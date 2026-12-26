import type { WordNode } from "src/types/internal/WordNode";
import { names } from "src/utils/internal/names";

type Open = { name: string; nodes: WordNode[] };

// A marked value, or a tag. Only a tag of a translation has attributes, as the types refuse them in the code.
const PIECE = new RegExp(
  `\uFDD0([^\uFDD1]*)\uFDD1|<(/?)(${names.tag})(?:\\s+[\\w:-]+\\s*=\\s*(?:"[^"]*"|'[^']*'|[^\\s"'<>]+))*\\s*(/?)>`,
  "g",
);

/** Finds the tags and the values in words. A tag that does not fit is left out, and `isWhole` says so. */
export const parseWords = (words: string) => {
  const root: WordNode[] = [];
  const open: Open[] = [];
  let isWhole = true;
  let from = 0;

  const add = (...nodes: WordNode[]) => {
    (open.at(-1)?.nodes ?? root).push(...nodes);
  };

  const addWords = (text: string) => {
    if (text !== "") {
      add({ kind: "words", text });
    }
  };

  /** Ends the tags from a depth on, and gives what stood in all of them. */
  const end = (depth: number) => {
    const nodes = open.slice(depth).flatMap((tag) => tag.nodes);

    open.length = depth;

    return nodes;
  };

  const close = (name: string) => {
    const depth = open.map((tag) => tag.name).lastIndexOf(name);

    if (depth === -1) {
      isWhole = false;

      return;
    }

    // Tags in it that nobody closed are only their words.
    if (depth < open.length - 1) {
      isWhole = false;
    }

    const nodes = end(depth);

    add({ kind: "tag", name, nodes });
  };

  for (const match of words.matchAll(PIECE)) {
    const [piece, value, slash, name = "", alone] = match;

    addWords(words.slice(from, match.index));
    from = match.index + piece.length;

    if (value !== undefined) {
      add({ kind: "value", text: value });
    } else if (alone === "/") {
      add({ kind: "tag", name, nodes: [] });
    } else if (slash === "") {
      open.push({ name, nodes: [] });
    } else {
      close(name);
    }
  }

  addWords(words.slice(from));

  if (open.length > 0) {
    isWhole = false;

    const nodes = end(0);

    add(...nodes);
  }

  return { nodes: root, isWhole };
};
