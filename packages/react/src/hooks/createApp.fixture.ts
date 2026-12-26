import { Gloss, type GlossError } from "@priemskiyyy/gloss";
import { lingui } from "@priemskiyyy/gloss-lingui";

declare module "src/types/Register" {
  interface Register {
    gloss: ReturnType<typeof createApp>["gloss"];
  }
}

const uk = {
  "Hello {name}": "Привіт {name}",
  "Read the <link>terms of {name}</link> now":
    "Прочитайте зараз <link>умови {name}</link>",
  "{count, plural, one {# day} other {# days}}":
    "{count, plural, one {# день} few {# дні} many {# днів} other {# дня}}",
  Settings: "Налаштування",
};

/** The Gloss of a small app. */
export const createApp = ({
  loadUkrainian = () => Promise.resolve(uk),
}: { loadUkrainian?: () => Promise<typeof uk> } = {}) => {
  const errors: GlossError[] = [];

  const gloss = new Gloss({
    source: "en",
    adapter: lingui(),
    languages: { uk: loadUkrainian, ar: {} },
    onError: (error) => {
      errors.push(error);
    },
  });

  return { gloss, errors, uk };
};
