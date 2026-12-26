/** What an app would show, and what is wrong with it. */
export type Examined = {
  words: string;
  /** Said for whoever reads it: "it shows a brace: {". Empty when all is well. */
  faults: string[];
};
