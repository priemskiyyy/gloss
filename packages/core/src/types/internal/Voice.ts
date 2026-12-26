/** Where the words go to: a string, or whatever a framework shows. */
export type Voice<Node> = {
  join: (parts: (Node | string)[]) => Node | string;
  /** Whether a tag gave something that can be shown there. */
  canShow: (result: Node | string) => boolean;
};
