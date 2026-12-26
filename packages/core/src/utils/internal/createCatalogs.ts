import type { AdapterSession } from "src/types/AdapterSession";
import type { CatalogSource } from "src/types/CatalogSource";
import type { Syntax } from "src/types/Syntax";
import { isPromise } from "src/utils/common/isPromise";
import { GlossError } from "src/utils/GlossError";
import { readCatalog } from "src/utils/internal/readCatalog";

const FORM = /_(?:zero|one|two|few|many|other)$/;

const createFailure = (language: string, cause: unknown) =>
  new GlossError({
    code: "load-failed",
    message: `the file of "${language}" did not come.`,
    language,
    cause,
  });

/** Holds what was loaded. Each language comes once, and a failure is forgotten, so that it may be tried again. */
export const createCatalogs = ({
  source,
  languages,
  session,
  syntax,
  tell,
  onArrive,
}: {
  source: string;
  languages: { [language: string]: CatalogSource };
  session: AdapterSession;
  syntax: Syntax;
  tell: (error: GlossError) => void;
  /** Runs at once when a catalog is there. The file of the source changes the words of every language. */
  onArrive: () => void;
}) => {
  const ready = new Map<string, Set<string>>();
  const loading = new Map<string, Promise<GlossError | null>>();

  const take = (language: string, file: unknown) => {
    const catalog = readCatalog(file);
    const ids = new Set(Object.keys(catalog));

    if (syntax === "i18next") {
      // It keeps the forms of a text under ids of their own: `{{count}} days_few`.
      for (const id of Object.keys(catalog)) {
        ids.add(id.replace(FORM, ""));
      }
    }

    session.load(language, catalog);
    ready.set(language, ids);
    onArrive();
  };

  /** Waits for a file. It ends with what went wrong, and never rejects. */
  const wait = async (language: string, file: Promise<unknown>) => {
    try {
      take(language, await file);

      return null;
    } catch (cause) {
      return createFailure(language, cause);
    } finally {
      loading.delete(language);
    }
  };

  /** Brings one catalog. `null` when it is there, also when there is none, and otherwise a promise of what went wrong. */
  const loadOne = (language: string) => {
    const from = languages[language];
    const known = loading.get(language);

    if (known !== undefined) {
      return known;
    }

    if (ready.has(language) || from === undefined) {
      return null;
    }

    try {
      const file = typeof from === "function" ? from() : from;

      if (isPromise(file)) {
        const waiting = wait(language, file);

        loading.set(language, waiting);

        return waiting;
      }

      take(language, file);

      return null;
    } catch (cause) {
      const failure = createFailure(language, cause);

      return Promise.resolve(failure);
    }
  };

  /** The same for a language and the source, which stands in for what is missing. Without the file of the source there is still its text in the code. */
  const load = (language: string) => {
    const own = loadOne(language);
    const spare = language === source ? null : loadOne(source);

    if (own === null && spare === null) {
      return null;
    }

    return Promise.all([own, spare]).then(([error, spareError]) => {
      if (spareError !== null) {
        tell(spareError);
      }

      return error;
    });
  };

  return {
    has: (language: string, id: string) =>
      ready.get(language)?.has(id) ?? false,
    /** Changes whenever a text of this language may be another one, and also when the source did, which stands in for what is missing. */
    getVersion: (language: string) =>
      `${ready.has(language)} ${ready.has(source)}`,
    load,
  };
};
