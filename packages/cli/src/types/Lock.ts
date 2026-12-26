import type { LockedText } from "src/types/LockedText";

/** What `gloss.lock.json` holds: an id, and what the code said about it. */
export type Lock = Map<string, LockedText>;
