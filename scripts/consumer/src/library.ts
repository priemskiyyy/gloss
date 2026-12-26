import { Gloss } from "@priemskiyyy/gloss";
import type { Adapter, GlossOptions, Translate } from "@priemskiyyy/gloss";
import { createMockAdapter } from "@priemskiyyy/gloss/mock";
import { createExaminer } from "@priemskiyyy/gloss/tools";
import { config } from "@priemskiyyy/gloss-cli";
import { i18next } from "@priemskiyyy/gloss-i18next";
import { lingui } from "@priemskiyyy/gloss-lingui";
import {
  createGlossReact,
  useGloss,
  useLanguage,
} from "@priemskiyyy/gloss-react";
import { gloss } from "./gloss.js";

// What somebody exports from a package of their own. TypeScript writes its types down, and can only use names that Gloss exports.

export const greet = (t: Translate<"icu", false>) =>
  t("Hello {name}", { name: "Ada" });

export const { t, format, language } = gloss;

export const { t: tByKey } = new Gloss({
  source: "en",
  adapter: i18next(),
  keys: true,
  languages: {},
});

export const useWords = () => useGloss();

export const useSettings = () => useLanguage();

// The declarations of a package may know less than its sources, and only an app that installed it finds out.
export const useMistakes = () => {
  const { t } = useGloss();
  const { id, set } = useLanguage();
  const known: "en" | "uk" = id;

  return [
    known,
    // @ts-expect-error no such language
    set("fr"),
    // @ts-expect-error the value is forgotten
    t("Hello {name}"),
    // @ts-expect-error no such language
    gloss.in("fr"),
    // @ts-expect-error no such language either
    gloss.language.set("fr"),
  ];
};

export const openPage = () => gloss.in("uk");

export const createOld = () =>
  new Gloss({
    source: "en",
    adapter: i18next(),
    keys: true,
    languages: { de: { "Cart.days_one": "{{count}} Tag" } },
  });

export const wrap = <Native>(
  adapter: Adapter<"icu", Native>,
  options: Omit<
    GlossOptions<"icu", Native, "en", Record<never, never>, false>,
    "adapter"
  >,
) => new Gloss({ ...options, adapter });

export const mock = createMockAdapter();

export const examine = createExaminer({
  adapter: lingui(),
  source: "en",
  language: "uk",
  catalog: {},
});

export const tool = config({
  code: "src",
  catalogs: "languages",
  source: "en",
  adapter: () => i18next(),
});

export const openOwn = () =>
  new Gloss({ source: "en", adapter: lingui(), languages: { de: {} } });

export const own = createGlossReact<ReturnType<typeof openOwn>>();

export const { GlossProvider: OwnProvider, useGloss: useOwn } = own;

export const useOwnMistakes = () => {
  const { t } = useOwn();
  const known: "en" | "de" = own.useLanguage().id;

  return [
    known,
    // @ts-expect-error the value is forgotten
    t("Hello {name}"),
    // @ts-expect-error a language of the app
    own.useLanguage().set("uk"),
  ];
};
