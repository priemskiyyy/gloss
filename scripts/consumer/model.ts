import type { Model } from "@priemskiyyy/gloss-cli";

const WORDS: { [id: string]: string } = {
  "Hello {name}": "Привіт, {name}",
  "Read the <link>terms</link>": "Прочитайте <link>умови</link>",
  "{count, plural, one {# day} other {# days}}":
    "{count, plural, one {# день} few {# дні} many {# днів} other {# дня}}",
};

export const model: Model = async ({ texts }) =>
  Object.fromEntries(texts.map(({ id }) => [id, WORDS[id] ?? ""]));
