import type { WordNode } from "src/types/internal/WordNode";

/** A text with its values, ready to be shown, and what is wrong with it. */
export type Spoken = { nodes: WordNode[]; faults: string[] };
