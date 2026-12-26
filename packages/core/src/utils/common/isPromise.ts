/** Asks for `then`, because a phone has several kinds of promises, and `instanceof` knows only one. */
export const isPromise = (value: unknown): value is Promise<unknown> =>
  typeof value === "object" &&
  value !== null &&
  "then" in value &&
  typeof value.then === "function";
