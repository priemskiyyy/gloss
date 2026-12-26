declare const hint: unique symbol;

/**
 * Nothing fits this type, so the sentence stands in the error of the compiler.
 *
 * @example
 * type Wrong = Hint<"This text needs {name}. Pass it as the second argument">;
 */
export type Hint<Sentence extends string> = { [hint]: Sentence };
