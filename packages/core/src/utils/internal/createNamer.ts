import type { Name } from "src/types/Name";
import type { Names } from "src/types/Names";
import { createCache } from "src/utils/common/createCache";
import { GlossError } from "src/utils/GlossError";
import { nameLanguage } from "src/utils/nameLanguage";

/** Names languages. Asked only when somebody shows a name, because a phone may not know it. Then it is the id, since a list of languages without one name is better than no app. */
export const createNamer = (
  names: Names | undefined,
  tell: (error: GlossError) => void,
) => {
  const say = createCache(({ id, inside }: { id: string; inside: string }) => {
    const written = names?.[id]?.[inside];

    if (written !== undefined) {
      return written;
    }

    if (Intl.DisplayNames === undefined) {
      tell(
        new GlossError({
          code: "device-lacks",
          message: `this device cannot name "${id}" in "${inside}", so "${id}" is shown. Run "gloss extract", and pass languages.json as names.`,
          language: id,
        }),
      );

      return id;
    }

    return nameLanguage(id, inside);
  });

  return (id: string, inside: string): Name => ({
    get own() {
      return say({ id, inside: id });
    },
    get local() {
      return say({ id, inside });
    },
  });
};
