import {
  browser,
  Gloss,
  phone,
  type Adapter,
  type GlossError,
  type Needs,
  type Source,
} from "src/index";
import { match } from "ts-pattern";

declare const adapter: Adapter<"icu", { mine: true }>;

const gloss = new Gloss({
  source: "en",
  adapter,
  languages: {
    uk: () => import("src/contracts/uk.contracts"),
    "pt-BR": () => Promise.resolve({ Open: "Abrir" }),
    de: { Open: "Offen" },
  },
  storage: localStorage,
  detect: [browser(), phone(() => [{ languageTag: "uk-UA" }]), () => "uk"],
});

type Id = "en" | "uk" | "pt-BR" | "de";

export const id: Id = gloss.language.id;
export const matched: Id = gloss.match(["ja"]);
export const native: true = gloss.native.mine;
export const source: Source<"icu", false, Id> = gloss;

export const page = async () => {
  const { t, format, language } = await gloss.in("uk", { timeZone: "UTC" });
  const { status } = language;

  return match(status)
    .with({ state: "loading" }, ({ language: wanted }): Id => wanted)
    .with({ state: "failed" }, ({ error }: { error: GlossError }) => error.code)
    .with({ state: "ready" }, () => t("Open") + format.date(new Date()))
    .exhaustive();
};

export const choose = async () => {
  const switched = await gloss.language.set("uk");

  // @ts-expect-error it is there only after a failure
  return switched.error;
};

// @ts-expect-error no such language
export const french = gloss.language.set("fr");
// @ts-expect-error no such language
export const frenchPage = gloss.in("fr");
// @ts-expect-error nobody passes a language around
gloss.t("Open", "uk");

export const withoutSource = new Gloss({
  source: "en",
  adapter,
  // @ts-expect-error a number is no text
  languages: { uk: { Open: 5 } },
});

type Hello = Needs<
  "icu",
  "Hello {name}, <b>{count, plural, one {# day} other {# days}}</b>"
>;

export const hello: Hello = {
  name: "Ada",
  count: 5,
  b: (words) => words,
};

export const wrong: Hello = {
  name: "Ada",
  // @ts-expect-error counting takes a number
  count: "5",
  b: (words) => words,
};
