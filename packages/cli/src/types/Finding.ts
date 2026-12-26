/** Something that `check` found. Only what is odd may stay. */
export type Finding = {
  kind: "code" | "missing" | "old" | "wrong" | "odd";
  /** `null` when it is about the code. */
  language: string | null;
  id: string | null;
  text: string | null;
  /** The translation, when there is one. */
  words: string | null;
  said: string;
};
