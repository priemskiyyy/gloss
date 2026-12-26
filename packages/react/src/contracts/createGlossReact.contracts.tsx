import { Gloss } from "@priemskiyyy/gloss";
import { i18next } from "@priemskiyyy/gloss-i18next";
import type { ReactNode } from "react";
import { createApp } from "src/hooks/createApp.fixture";
import { createGlossReact } from "src/index";

const openGloss = () =>
  new Gloss({
    source: "en",
    adapter: i18next(),
    keys: true,
    languages: { fr: {} },
  });

export const { GlossProvider, useGloss, useLanguage } =
  createGlossReact<ReturnType<typeof openGloss>>();

export const Card = () => {
  const { t } = useGloss();
  const { id, set } = useLanguage();

  // The app registered ICU without keys, and English, Ukrainian and Arabic. None of that counts here.
  const language: "en" | "fr" = id;

  const rich: ReactNode = t("cart.link", "See <a>{{name}}</a>", {
    name: "Ada",
    a: (words) => <b>{words}</b>,
  });

  return [
    language,
    rich,
    // @ts-expect-error a text of this library has a key
    t("Save"),
    // @ts-expect-error the value is forgotten
    t("cart.name", "Cart of {{name}}"),
    // @ts-expect-error a language of the app, and not of this library
    set("uk"),
  ];
};

export const own = <GlossProvider gloss={openGloss()}>x</GlossProvider>;

const { gloss } = createApp();

// @ts-expect-error the Gloss of the app has other texts and other languages
export const other = <GlossProvider gloss={gloss}>x</GlossProvider>;

const { GlossProvider: Forgotten } = createGlossReact();

// @ts-expect-error nobody said which Gloss
export const forgotten = <Forgotten gloss={gloss}>x</Forgotten>;

const { GlossProvider: Called } = createGlossReact<typeof openGloss>();

// @ts-expect-error it is a function that opens one
export const called = <Called gloss={gloss}>x</Called>;

const { GlossProvider: WithoutKeys } = createGlossReact<typeof gloss>();

// @ts-expect-error this library writes ICU without keys
export const keyed = <WithoutKeys gloss={openGloss()}>x</WithoutKeys>;

export const page = async () => (
  <WithoutKeys gloss={await gloss.in("uk")}>x</WithoutKeys>
);
