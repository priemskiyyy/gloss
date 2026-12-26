import type { LockedText } from "src/types/LockedText";

/** Whether nobody looked at these words yet. The wait ends when somebody changes them, and nobody has to say so. */
export const isWaiting = (
  locked: LockedText | undefined,
  language: string,
  words: string,
) => locked?.review?.[language] === words;
