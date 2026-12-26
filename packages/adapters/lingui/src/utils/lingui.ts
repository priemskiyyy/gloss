import { setupI18n, type I18n } from "@lingui/core";
import type { Adapter, Catalog } from "@priemskiyyy/gloss";
import type { Prepared } from "src/types/Prepared";
import { checkMoments } from "src/utils/internal/checkMoments";
import { checkValues } from "src/utils/internal/checkValues";
import { isMoment } from "src/utils/internal/isMoment";
import { readText } from "src/utils/internal/readText";

// Lingui looks for an id first. This one is in no catalog, so it takes the words that come with it.
const NOWHERE = "\u0000";

const createInstance = (locale: string, read: (text: string) => Prepared) => {
  const instance = setupI18n({ locale, messages: { [locale]: {} } });

  // Lingui's own compiler writes a broken text to the console and shows its code. This one throws, and reads each text once.
  instance.setMessagesCompiler((text) => read(text).tokens);

  return instance;
};

const createReader = (timeZone: string | undefined) => {
  const known = new Map<string, Prepared>();

  return (text: string) => {
    const prepared = known.get(text) ?? readText(text, timeZone);

    known.set(text, prepared);

    return prepared;
  };
};

/**
 * Texts as ICU writes them: `{count, plural, one {# day} other {# days}}`. Lingui reads them, and `gloss.native` has its instance for each language.
 *
 * @example
 * const gloss = new Gloss({
 *   source: "en",
 *   adapter: lingui(),
 *   languages: { uk: () => import("./languages/uk.json") },
 * });
 */
export const lingui = (): Adapter<"icu", Map<string, I18n>> => ({
  name: "lingui",
  syntax: "icu",
  open: () => {
    const native = new Map<string, I18n>();
    const catalogs = new Map<string, Catalog>();
    const readers = new Map<string, ReturnType<typeof createReader>>();
    const inZones = new Map<string, I18n>();

    const getReader = (timeZone: string | undefined) => {
      const name = timeZone ?? "";
      const reader = readers.get(name) ?? createReader(timeZone);

      readers.set(name, reader);

      return reader;
    };

    // Lingui shows one language with each instance, so each gets its own.
    const getInstance = (language: string, timeZone: string | undefined) => {
      const [instances, name] =
        timeZone === undefined
          ? [native, language]
          : [inZones, `${language} ${timeZone}`];

      const instance =
        instances.get(name) ?? createInstance(language, getReader(timeZone));

      instances.set(name, instance);

      return instance;
    };

    return {
      native,
      load: (language, catalog) => {
        catalogs.set(language, catalog);
        getInstance(language, undefined).load(language, catalog);
      },
      format: ({ id, text }, values, language, { timeZone }) => {
        const catalog = catalogs.get(language) ?? {};
        const words = Object.hasOwn(catalog, id) ? catalog[id] : undefined;
        const message = words ?? text;

        const read = getReader(undefined);
        const { demands } = read(message);

        checkValues(demands, values);
        checkMoments(demands, { values, readSource: () => read(text).demands });

        // Only a date needs the zone. A server with many of them would hold every text once for each.
        const zone = demands.some(isMoment) ? timeZone : undefined;

        return getInstance(language, zone)._({
          id: NOWHERE,
          message,
          values,
        });
      },
    };
  },
});
