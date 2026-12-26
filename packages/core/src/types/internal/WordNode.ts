/** A piece of what is shown. `words` came from a text, and `value` from the app. */
export type WordNode =
  | { kind: "words"; text: string }
  | { kind: "value"; text: string }
  | { kind: "tag"; name: string; nodes: WordNode[] };
