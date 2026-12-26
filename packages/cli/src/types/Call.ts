import type ts from "typescript";

/** One `t(…)`. */
export type Call = {
  node: ts.CallExpression;
  line: number;
  /** What a translator should know, from `// Translators: …`. */
  note: string | null;
  /** `null` when something of it is put together while the app runs. A choice between two texts has both. */
  texts: { id: string; text: string }[] | null;
};
