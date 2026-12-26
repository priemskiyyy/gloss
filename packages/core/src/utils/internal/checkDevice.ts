import { GlossError } from "src/utils/GlossError";

/** Complains when the app starts, and not in front of somebody who opens a list. */
export const checkDevice = (languages: string[]) => {
  if (typeof Intl === "undefined" || Intl.PluralRules === undefined) {
    throw new GlossError({
      code: "device-lacks",
      message:
        'this device has no Intl.PluralRules, so "1 day" and "5 days" cannot be told apart. In React Native, install hermes-intl, or import @formatjs/intl-pluralrules, before Gloss.',
    });
  }

  for (const language of languages) {
    try {
      Intl.getCanonicalLocales(language);
    } catch (cause) {
      throw new GlossError({
        code: "unknown-language",
        message: `"${language}" is no language. Write it as "pt-BR", with a hyphen.`,
        language,
        cause,
      });
    }
  }
};
