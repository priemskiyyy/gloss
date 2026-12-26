import type { FoundText } from "src/types/FoundText";
import type { Lock } from "src/types/Lock";
import { isOutdated } from "src/utils/internal/isOutdated";

/** Throws when the files are older than the code, before anybody works on texts that are gone. */
export const requireFresh = (texts: Map<string, FoundText>, lock: Lock) => {
  if (isOutdated(texts, lock)) {
    throw new Error('The code changed. Run "gloss extract" first.');
  }
};
