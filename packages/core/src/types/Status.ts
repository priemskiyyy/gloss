import type { GlossError } from "src/utils/GlossError";

/**
 * What happens to the language. `language` is the one that somebody asked for, and not the one that is shown.
 *
 * @example
 * match(status)
 *   .with({ state: "ready" }, () => null)
 *   .with({ state: "loading" }, ({ language }) => <Spinner />)
 *   .with({ state: "failed" }, ({ language }) => <Retry onPress={() => set(language)} />)
 *   .exhaustive();
 */
export type Status<Id extends string = string> =
  | { state: "ready" }
  | { state: "loading"; language: Id }
  | { state: "failed"; language: Id; error: GlossError };
