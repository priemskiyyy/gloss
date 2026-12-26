import "src/polyfills";
import { Gloss, type Catalog } from "@priemskiyyy/gloss";
import { createRandom, hardTexts } from "@priemskiyyy/gloss/tools";
import { i18next } from "@priemskiyyy/gloss-i18next";
import { lingui } from "@priemskiyyy/gloss-lingui";
import { report } from "src/report";

const COUNTS = [0, 1, 2, 3, 5, 11, 21, 22, 100, 1.5, -1, 1_000_000];
const SIGNS: [string, ...string[]] = ["{", "}", "<", ">", "'", "#", "</", ","];
const AT = Date.UTC(2027, 0, 10, 12);
const TEXTS = 4_000;

const HELLO = "Hello {name}";
const DAYS = "{count, plural, one {# day} other {# days}}";
const TERMS = "Read the <link>terms</link>, {name}";
const ROLE = "{role, select, admin {All} other {Some}} of {name}";
const SINCE = "Since {at, date, long}";

const UKRAINIAN = {
  [HELLO]: "Привіт, {name}",
  [DAYS]:
    "{count, plural, one {# день} few {# дні} many {# днів} other {# дня}}",
  [TERMS]: "Прочитайте <link>умови</link>, {name}",
  [ROLE]: "{role, select, admin {Усе} other {Дещо}} з {name}",
  [SINCE]: "З {at, date, long}",
};

const ARABIC = {
  [DAYS]:
    "{count, plural, zero {لا أيام} one {يوم} two {يومان} few {# أيام} many {# يوما} other {# يوم}}",
};

const link = (words: string) => `(${words})`;

const createGloss = (uk: Catalog, errors: string[] = []) =>
  new Gloss({
    source: "en",
    adapter: lingui(),
    languages: { uk: () => Promise.resolve(uk), ar: ARABIC },
    now: () => AT,
    onError: ({ code }) => {
      errors.push(code);
    },
  });

const sayAll = async (uk: Catalog, language: "en" | "uk" | "ar") => {
  const errors: string[] = [];

  const { t, format } = await createGloss(uk, errors).in(language, {
    timeZone: "UTC",
  });

  return {
    language,
    errors,
    words: [
      ...hardTexts.flatMap((name) => [
        t(HELLO, { name }),
        t(TERMS, { name, link }),
        t(ROLE, { name, role: name }),
      ]),
      ...COUNTS.map((count) => t(DAYS, { count })),
      t(ROLE, { name: "Ada", role: "admin" }),
      t(SINCE, { at: AT }),
      format.number(1234.5),
    ],
  };
};

/** Relative times and lists come from the polyfills, which know no Arabic here. */
const sayOwn = async (language: "en" | "uk") => {
  const { format } = await createGloss({}).in(language);

  return [
    format.relative(AT - 86_400_000),
    format.relative(AT + 7_200_000),
    format.list(["Ada", "Grace", "Linus"]),
  ];
};

/** The Ukrainian file, with one sign too much in each text, some of them in place of up to three others. */
const sayBroken = async () => {
  const random = createRandom("hermes");
  const said: string[] = [];

  for (let round = 0; round < 60; round += 1) {
    const broken = Object.fromEntries(
      Object.entries(UKRAINIAN).map(([id, words]) => {
        const place = random.below(words.length + 1);

        return [
          id,
          words.slice(0, place) +
            random.pick(SIGNS) +
            words.slice(place + random.below(4)),
        ];
      }),
    );

    const { t } = await createGloss(broken).in("uk", { timeZone: "UTC" });

    said.push(
      t(HELLO, { name: "Ada" }),
      t(DAYS, { count: 5 }),
      t(TERMS, { name: "Ada", link }),
      t(ROLE, { name: "Ada", role: "admin" }),
      t(SINCE, { at: AT }),
    );
  }

  return said;
};

const sayWithI18next = async () => {
  const gloss = new Gloss({
    source: "en",
    adapter: i18next(),
    languages: {
      en: {
        "{{count}} days_one": "{{count}} day",
        "{{count}} days_other": "{{count}} days",
      },
      uk: {
        "{{count}} days_one": "{{count}} день",
        "{{count}} days_few": "{{count}} дні",
        "{{count}} days_many": "{{count}} днів",
        "{{count}} days_other": "{{count}} дня",
      },
    },
  });

  const pages = await Promise.all([gloss.in("en"), gloss.in("uk")]);

  return pages.flatMap(({ t }) =>
    COUNTS.map((count) => t("{{count}} days", { count })),
  );
};

const switchLanguages = async () => {
  const gloss = createGloss(UKRAINIAN);
  const seen: string[] = [];

  gloss.subscribe(() => {
    seen.push(`${gloss.language.id} ${gloss.t(DAYS, { count: 5 })}`);
  });

  const answers = await Promise.all([
    gloss.language.set("uk"),
    gloss.language.set("ar"),
  ]);

  return { seen, answers: answers.map(({ status }) => status) };
};

const time = async (work: () => unknown) => {
  const start = Date.now();

  await work();

  return Date.now() - start;
};

const measure = async () => {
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
  const gloss = createGloss(uk);

  const speak = () => {
    for (const text of texts) {
      // The compiler of TypeScript knows none of these texts, so they go past it.
      Reflect.apply(gloss.t, null, [text, { name: "Ada", count: 5 }]);
    }
  };

  return {
    switch: await time(() => gloss.language.set("uk")),
    first: await time(speak),
    again: await time(speak),
  };
};

const run = async () => {
  report({
    words: {
      said: [
        await sayAll(UKRAINIAN, "en"),
        await sayAll(UKRAINIAN, "uk"),
        await sayAll(UKRAINIAN, "ar"),
      ],
      own: [await sayOwn("en"), await sayOwn("uk")],
      broken: await sayBroken(),
      i18next: await sayWithI18next(),
      switched: await switchLanguages(),
    },
    took: await measure(),
  });
};

run().catch((error: unknown) => {
  report({ error: String(error) });
});
