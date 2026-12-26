import { Gloss } from "@priemskiyyy/gloss";
import { lingui } from "@priemskiyyy/gloss-lingui";

const TEXTS = 4_000;

const time = async (work: () => unknown) => {
  const start = performance.now();

  await work();

  return Math.round((performance.now() - start) * 10) / 10;
};

export const measure = async () => {
  const texts = Array.from({ length: TEXTS }, (_, index) => {
    if (index % 4 === 0) {
      return `Text ${index} for {name}`;
    }

    if (index % 4 === 1) {
      return `${index}: {count, plural, one {# day} other {# days}}`;
    }

    return `Text ${index}`;
  });

  const uk = Object.fromEntries(texts.map((text) => [text, text]));

  const gloss = new Gloss({
    source: "en",
    adapter: lingui(),
    languages: { uk },
  });

  const sayAll = () => {
    for (const text of texts) {
      // The compiler of TypeScript knows none of these texts, so they go past it.
      Reflect.apply(gloss.t, null, [text, { name: "Ada", count: 5 }]);
    }
  };

  const switched = await time(() => gloss.language.set("uk"));
  const first = await time(sayAll);
  const second = await time(sayAll);

  return `4,000 texts: ${switched} ms to switch, ${first} ms to say all, ${second} ms to say them again`;
};
