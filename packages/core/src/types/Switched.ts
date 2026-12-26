import type { GlossError } from "src/utils/GlossError";

/** What became of a switch. `replaced`: somebody chose another language in the meantime, and that one is shown. */
export type Switched =
  | { status: "done" }
  | { status: "replaced" }
  | { status: "failed"; error: GlossError };
