import { Gloss, type GlossError } from "@priemskiyyy/gloss";
import { i18next } from "@priemskiyyy/gloss-i18next";
import { lingui } from "@priemskiyyy/gloss-lingui";
import { createMockAdapter } from "@priemskiyyy/gloss/mock";
import type { ReactNode } from "react";
import { createApp } from "src/hooks/createApp.fixture";
import { GlossProvider, useGloss, useLanguage, type T } from "src/index";
import type { RegisteredIn } from "src/types/RegisteredIn";

type Role = "OWNER" | "MEMBER";

const { gloss } = createApp();

const roles = {
  OWNER: (t: T) => t("Owner"),
  MEMBER: (t: T) => t("Member of {name}", { name: "Ada" }),
};

const formatRole = (role: Role, t: T): string => roles[role](t);

export const Screen = () => {
  const { t, format } = useGloss();
  const { status, id } = useLanguage();

  const text: string = t("Hello {name}", { name: "Ada" });

  const rich: ReactNode = t("See <link>{name}</link>", {
    name: "Ada",
    link: (words) => <a href="/">{words}</a>,
  });

  const verb: string = t.as("verb", "Open");
  const language: "en" | "uk" | "ar" = id;
  const price: string = format.number(5);

  // @ts-expect-error a text with a tag is no string in React
  const wrong: string = t("<b>x</b>", { b: (words) => <b>{words}</b> });

  if (status.state === "failed") {
    const error: GlossError = status.error;
    const wanted: "en" | "uk" | "ar" = status.language;

    return [error.code, wanted];
  }

  return [
    text,
    rich,
    verb,
    language,
    price,
    wrong,
    formatRole("OWNER", t),
    // The words outside of React fit a function that takes those of React.
    formatRole("MEMBER", gloss.t),
  ];
};

export const useFrench = () => {
  const { set } = useLanguage();

  // @ts-expect-error no such language
  return set("fr");
};

export const app = (
  <GlossProvider gloss={gloss}>
    <Screen />
  </GlossProvider>
);

export const page = async () => (
  <GlossProvider gloss={await gloss.in("uk")}>
    <Screen />
  </GlossProvider>
);

const withOther = new Gloss({
  source: "en",
  adapter: createMockAdapter().adapter,
  languages: { uk: {}, ar: {} },
});

const withKeys = new Gloss({
  source: "en",
  keys: true,
  adapter: lingui(),
  languages: { uk: {}, ar: {} },
});

const withBraces = new Gloss({
  source: "en",
  adapter: i18next(),
  languages: { uk: {}, ar: {} },
});

const withoutArabic = new Gloss({
  source: "en",
  adapter: lingui(),
  languages: { uk: {} },
});

// A test may bring a mock of the same syntax and the same languages.
export const mocked = <GlossProvider gloss={withOther}>x</GlossProvider>;

// @ts-expect-error the hooks expect a text, and this one takes a key first
export const keyed = <GlossProvider gloss={withKeys}>x</GlossProvider>;

// @ts-expect-error the texts of the app are written for ICU
export const braces = <GlossProvider gloss={withBraces}>x</GlossProvider>;

// @ts-expect-error the settings could choose Arabic, and nobody has it
export const fewer = <GlossProvider gloss={withoutArabic}>x</GlossProvider>;

type IsNobody = RegisteredIn<object> extends null ? true : false;

export const nobody: IsNobody = true;
