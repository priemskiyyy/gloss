/** Puts words, and what the tags gave, one after the other. In React that is a fragment. */
export type Join<Node> = (parts: (Node | string)[]) => Node | string;
