/** Says how the words inside a tag look. */
export type Tag<Node> = (words: Node | string) => Node | string;
