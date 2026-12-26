import type { KeyValueStoreLike } from "src/types/KeyValueStoreLike";
import { GlossError } from "src/utils/GlossError";

const KEY = "gloss.language";

/** Keeps the choice in the store of the app. A store may be slow, so an older choice never overtakes a newer one. */
export const createKeeper = (
  storage: KeyValueStoreLike | undefined,
  tell: (error: GlossError) => void,
) => {
  let latest = 0;
  let queue = Promise.resolve();

  return {
    read: () => storage?.getItem(KEY),
    keep: (language: string) => {
      latest += 1;

      const own = latest;

      queue = queue.then(async () => {
        if (own !== latest) {
          return;
        }

        try {
          await storage?.setItem(KEY, language);
        } catch (cause) {
          tell(
            new GlossError({
              code: "storage-failed",
              message: "the language could not be kept.",
              language,
              cause,
            }),
          );
        }
      });

      return queue;
    },
  };
};
