import { protect } from "src/utils/common/protect";
import type { GlossError } from "src/utils/GlossError";

/** Tells the app what went wrong. A list with a hundred rows has one problem and not a hundred, so each text is told once. So is a file that two of them waited for. */
export const createTeller = (
  onError: ((error: GlossError) => unknown) | undefined,
) => {
  const told = new Set<string>();
  const known = new WeakSet<GlossError>();

  return (error: GlossError) => {
    if (known.has(error)) {
      return;
    }

    known.add(error);

    const { code, language, text, message } = error;

    // A file that did not come may fail again, and that is news. What a phone lacks stays away.
    if (text !== null || code === "value-wrong" || code === "device-lacks") {
      const name = JSON.stringify([code, language, text ?? message]);

      if (told.has(name)) {
        return;
      }

      told.add(name);
    }

    protect(() => onError?.(error));
  };
};
