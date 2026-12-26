import { nameLanguage } from "@priemskiyyy/gloss/tools";

const suggest = (written: string) => {
  if (!/^[a-z]{2}$/i.test(written)) {
    return "";
  }

  const region = written.toUpperCase();

  const regions = new Intl.DisplayNames(["en"], {
    type: "region",
    fallback: "none",
  });

  if (regions.of(region) === undefined) {
    return "";
  }

  // People often write the country: "ua" for "uk", and "cz" for "cs".
  const { language } = new Intl.Locale("und", { region }).maximize();

  return ` That is a country. Do you mean "${language}"?`;
};

const normalise = (written: string) => {
  try {
    return new Intl.Locale(written).toString();
  } catch {
    throw new Error(
      `"${written}" is no language. Write it like "uk" or "pt-BR".`,
    );
  }
};

/** Reads a language that somebody typed, and writes it as everybody does: `pt-br` is `pt-BR`. It throws when nobody speaks it. */
export const readLanguage = (written: string) => {
  const language = normalise(written);

  if (nameLanguage(language, "en") === language) {
    throw new Error(`Nobody speaks "${written}".${suggest(written)}`);
  }

  return language;
};
