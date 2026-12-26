import type { Catalog } from "src/types/Catalog";
import type { MockAdapter } from "src/types/mock/MockAdapter";
import type { Values } from "src/types/Values";

const say = (words: string, values: Values) =>
  words.replaceAll(/\{([^{}]*)\}|[{}]/g, (piece, name: string | undefined) => {
    if (name === undefined || !Object.hasOwn(values, name)) {
      throw new Error(`Nothing for ${piece}`);
    }

    return String(values[name]);
  });

/**
 * An adapter without a library, for tests of what is built on Gloss. It knows `{name}` and no plurals, and breaks what you tell it to.
 *
 * @example
 * const mock = createMockAdapter();
 * const gloss = new Gloss({ source: "en", adapter: mock.adapter, languages: {} });
 *
 * mock.break("Hello {name}");
 */
export const createMockAdapter = (): MockAdapter => {
  const broken = new Set<string>();
  const asked: MockAdapter["asked"] = [];

  return {
    asked,
    break: (id) => {
      broken.add(id);
    },
    adapter: {
      name: "mock",
      syntax: "icu",
      open: () => {
        const native = new Map<string, Catalog>();

        return {
          native,
          load: (language, catalog) => {
            native.set(language, catalog);
          },
          format: ({ id, text }, values, language) => {
            asked.push({ id, language });

            // Gloss asks for the text of the code under another id, so that one never breaks.
            if (broken.has(id)) {
              throw new Error(`"${id}" was broken by the test`);
            }

            const known = new Map(Object.entries(native.get(language) ?? {}));

            return say(known.get(id) ?? text, values);
          },
        };
      },
    },
  };
};
