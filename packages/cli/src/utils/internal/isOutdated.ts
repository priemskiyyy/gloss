import type { FoundText } from "src/types/FoundText";
import type { Lock } from "src/types/Lock";

/** Whether the code has other texts than the last time that somebody ran `gloss extract`. */
export const isOutdated = (texts: Map<string, FoundText>, lock: Lock) =>
  lock.size !== texts.size ||
  [...texts].some(([id, { text }]) => lock.get(id)?.text !== text);
