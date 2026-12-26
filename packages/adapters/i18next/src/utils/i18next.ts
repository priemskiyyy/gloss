import type { Adapter } from "@priemskiyyy/gloss";
import { createInstance, type i18n, type TOptions } from "i18next";
import { checkText } from "src/utils/internal/checkText";
import { readDetails } from "src/utils/internal/readDetails";
import { readValues } from "src/utils/internal/readValues";

const NAMESPACE = "gloss";
// No catalog has this id, so i18next takes the words that come with it.
const NOWHERE = "\u0000";
const FORM = /_(?:zero|one|two|few|many|other)$/;

const complain = () => {
  throw new Error("There is no value for a name in the text");
};

/**
 * Texts as i18next writes them: `Hello {{name}}`. A text with `{{count}}` keeps its forms in the catalogs, also in one of the source: `{{count}} days_one` and `{{count}} days_other`.
 *
 * It makes an instance of its own. Hand over yours to keep its formatters, one for each Gloss.
 *
 * @example
 * const gloss = new Gloss({
 *   source: "en",
 *   adapter: i18next(),
 *   languages: { en, uk: () => import("./languages/uk.json") },
 * });
 */
export const i18next = ({ sdk }: { sdk?: i18n } = {}): Adapter<
  "i18next",
  i18n
> => ({
  name: "i18next",
  syntax: "i18next",
  open: ({ source }) => {
    const native = sdk ?? createInstance();

    // Yours may be on its way. It takes texts from the moment that you called `init`.
    if (!native.isInitialized && !native.isInitializing) {
      native
        .init({
          lng: source,
          fallbackLng: false,
          resources: {},
          ns: NAMESPACE,
          initAsync: false,
          load: "currentOnly",
          keySeparator: false,
          nsSeparator: false,
          interpolation: { escapeValue: false },
        })
        .catch(console.error);
    }

    const catalogs = new Map<string, Map<string, string>>();
    const known = new Map<string, Set<string>>();

    // Escaping is for HTML, and a value is text here. Said only to an instance that needs it, as it costs time.
    const plainly =
      native.options.interpolation?.escapeValue === false
        ? {}
        : { interpolation: { escapeValue: false } };

    return {
      native,
      load: (language, catalog) => {
        native.addResourceBundle(language, NAMESPACE, catalog, false, true);
        catalogs.set(language, new Map(Object.entries(catalog)));
        known.set(
          language,
          new Set(
            Object.keys(catalog).flatMap((id) => [id, id.replace(FORM, "")]),
          ),
        );
      },
      format: ({ id, text }, values, language, { timeZone }) => {
        const has = (one: string) => known.get(language)?.has(one) ?? false;
        const catalog = catalogs.get(language) ?? new Map<string, string>();

        const given = readValues(values, text);
        const { count } = given;

        const inside: TOptions = {
          lng: language,
          lngs: [language],
          ns: NAMESPACE,
          keySeparator: false,
          nsSeparator: false,
          missingInterpolationHandler: complain,
        };

        const place = { lng: language, timeZone };

        const answer = native.t(has(id) ? id : NOWHERE, {
          ...inside,
          ...plainly,
          ...(typeof count === "number" ? { count } : {}),
          defaultValue: text,
          returnDetails: true,
          // The values stand apart from the options, so that one may be called `lng`. A nested text gets only what is in `replace`, so the options are in there too.
          replace: { ...inside, ...given },
          formatParams: Object.fromEntries(
            Object.keys(given).map((name) => [name, place]),
          ),
        });

        const { res, exactUsedKey } = readDetails(answer);

        const words = has(id) ? catalog.get(exactUsedKey) : text;

        if (words === undefined) {
          throw new Error("The form for this number is missing");
        }

        checkText(words, { catalog, values: given });

        return res;
      },
    };
  },
});
