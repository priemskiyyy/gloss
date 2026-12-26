import type { Entries } from "src/types/Entries";

/** All words of a text as one, to see whether somebody changed them. */
export const joinWords = (entries: Entries) => [...entries.values()].join("\n");
