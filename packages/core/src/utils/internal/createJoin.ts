import type { Join } from "src/types/Join";

/** Words side by side become one piece, and what is only words stays a string. The app joins the rest. */
export const createJoin =
  <Node>(join: Join<Node>) =>
  (parts: (Node | string)[]) => {
    const pieces: (Node | string)[] = [];

    for (const part of parts) {
      const before = pieces.at(-1);

      if (typeof part === "string" && typeof before === "string") {
        pieces[pieces.length - 1] = before + part;
      } else {
        pieces.push(part);
      }
    }

    const [first = "", ...others] = pieces;

    if (others.length === 0) {
      return first;
    }

    return join(pieces);
  };
