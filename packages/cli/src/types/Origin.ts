import type { LockedText } from "src/types/LockedText";

/** What was known about a text before, maybe under another id. */
export type Origin = {
  id: string;
  locked: LockedText;
  /** Whether another text has these words too. */
  isShared: boolean;
};
