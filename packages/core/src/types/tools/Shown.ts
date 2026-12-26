import type { GlossErrorCode } from "src/types/GlossErrorCode";

/** What somebody sees, and what `onError` hears of it. */
export type Shown = { words: string; told: GlossErrorCode[] };
