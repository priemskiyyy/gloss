import { adapterLaws } from "src/testing/adapterLaws";
import type { Catalog } from "src/types/Catalog";
import type { Message } from "src/types/Message";
import type { AdapterFixture } from "src/types/testing/AdapterFixture";
import type { Values } from "src/types/Values";
import { describe, expect, test } from "vitest";

type Asked = {
  values: Values;
  language: string;
  timeZone: string | undefined;
};

/** The pieces of a small adapter. A test takes one away, or puts a wrong one in its place. */
type Pieces = {
  createShelf: () => Map<string, Catalog>;
  put: (shelf: Map<string, Catalog>, language: string, all: Catalog) => void;
  find: (catalog: Catalog, message: Message) => string | undefined;
  /** What stands in a place: `{name}`, `{at, date}` or `{count: one=день, few=дні}`. */
  fill: (place: string, asked: Asked) => string;
  read: (text: string, fill: (place: string) => string) => string;
  choose: (asked: Asked) => Asked;
};

const count = ({ values, language }: Asked, forms: string) => {
  const form = new Intl.PluralRules(language).select(
    parseFloat(`${values["count"]}`),
  );

  const [, words] = new RegExp(`${form}=([^,]+)`).exec(forms) ?? [];

  if (words === undefined) {
    throw new Error(`There is no form ${form}`);
  }

  return `${values["count"]} ${words}`;
};

const createPieces = (): Pieces => ({
  createShelf: () => new Map<string, Catalog>(),
  put: (shelf, language, all) => {
    shelf.set(language, all);
  },
  find: (catalog, { id }) => {
    if (!Object.hasOwn(catalog, id)) {
      return undefined;
    }

    return catalog[id];
  },
  fill: (place, asked) => {
    const [name = "", forms = ""] = place.split(/[:,](.*)/);
    const value = asked.values[name];

    if (value === undefined || value === null) {
      throw new Error(`Nothing for ${name}`);
    }

    if (value instanceof Date) {
      return new Intl.DateTimeFormat(asked.language, {
        dateStyle: "long",
        timeZone: asked.timeZone,
      }).format(value);
    }

    if (name === "count") {
      return count(asked, forms);
    }

    return `${value}`;
  },
  read: (text, fill) =>
    text.replaceAll(/\{([^{}]*)\}|[{}]/g, (_, place: string | undefined) => {
      if (place === undefined) {
        throw new Error("A brace is open");
      }

      return fill(place);
    }),
  choose: (asked) => asked,
});

const build = ({
  createShelf,
  put,
  find,
  fill,
  read,
  choose,
}: Pieces): Omit<AdapterFixture, "name"> => ({
  create: () => ({
    name: "small",
    syntax: "icu",
    open: () => {
      const shelf = createShelf();

      return {
        native: null,
        load: (language, all) => {
          put(shelf, language, all);
        },
        format: (message, values, language, { timeZone }) => {
          const asked = choose({ values, language, timeZone });

          const text =
            find(shelf.get(asked.language) ?? {}, message) ?? message.text;

          return read(text, (place) => fill(place, asked));
        },
      };
    },
  }),
  write: {
    hello: (greeting) => `${greeting} {name}`,
    days: {
      text: "{count: one=day, other=days}",
      uk: { days: "{count: one=день, few=дні, many=днів, other=дня}" },
      withoutMany: { days: "{count: one=день, few=дні, other=дня}" },
    },
    moment: "{at, date}",
    broken: ["Hallo {name", "Hallo name}", "Hallo {somebody}"],
  },
});

type Spoil = (pieces: Pieces) => Partial<Pieces>;

/** For every law, the adapters that break it. */
const broken: { [Law in keyof typeof adapterLaws]: { [name: string]: Spoil } } =
  {
    "a text of the source needs no file": {
      "one that shows an id": () => ({
        find: (catalog, { id }) => catalog[id] ?? id,
      }),
    },
    "a translation wins, and what is missing is said in the source": {
      "one that never looks into a file": () => ({ find: () => undefined }),
      "one that shows an id": () => ({
        find: (catalog, { id }) => catalog[id] ?? id,
      }),
    },
    "Ukrainian counts in four ways": {
      "one that counts in English": ({ fill }) => ({
        fill: (place, asked) => fill(place, { ...asked, language: "en" }),
      }),
    },
    "a form that is missing never leaves an empty place": {
      "one that leaves it empty": ({ fill }) => ({
        fill: (place, asked) => {
          try {
            return fill(place, asked);
          } catch {
            return "";
          }
        },
      }),
    },
    "two languages at once do not meet": {
      "one that knows a language at a time": () => ({
        put: (shelf, language, all) => {
          shelf.clear();
          shelf.set(language, all);
        },
      }),
    },
    "a second file of a language wins": {
      "one that keeps the first": () => ({
        put: (shelf, language, all) => {
          if (!shelf.has(language)) {
            shelf.set(language, all);
          }
        },
      }),
    },
    "a value is text and never code": {
      "one that reads a value again": ({ read }) => ({
        read: (text, fill) => read(read(text, fill), fill),
      }),
      "one that writes it for a browser": ({ fill }) => ({
        fill: (place, asked) =>
          fill(place, asked).replaceAll("<", "&lt;").replaceAll(">", "&gt;"),
      }),
      "one that reads it again in a translation": ({ read, find }) => {
        let isTranslated = false;

        return {
          find: (catalog, message) => {
            const found = find(catalog, message);

            isTranslated = found !== undefined;

            return found;
          },
          read: (text, fill) => {
            const words = read(text, fill);

            if (isTranslated) {
              return read(words, fill);
            }

            return words;
          },
        };
      },
      "one that lets it move the text": ({ fill }) => ({
        read: (text, own) => text.replace("{name}", own("name")),
        fill,
      }),
    },
    "zero and an empty word are values too": {
      "one that asks whether there is anything": ({ fill }) => ({
        fill: (place, asked) => {
          if (!asked.values[place]) {
            throw new Error("Nothing");
          }

          return fill(place, asked);
        },
      }),
    },
    "a value may be called whatever the library calls its options": {
      "one that takes a value for an option": () => ({
        read: () => "wrong",
      }),
    },
    "a value that is forgotten throws, and leaves no empty place": {
      "one that writes undefined": () => ({
        fill: (place, { values }) => `${values[place]}`,
      }),
      "one that remembers the last call": () => {
        const seen: Values = {};

        return {
          choose: (asked) => {
            const { name } = asked.values;

            if (name !== undefined && name !== null) {
              seen["name"] = name;
            }

            return { ...asked, values: { ...asked.values, ...seen } };
          },
        };
      },
    },
    "an id may be a whole sentence with dots, colons and line breaks": {
      "one that takes a dot for a way into the file": ({ find }) => ({
        find: (catalog, message) =>
          find(catalog, { ...message, id: message.id.split(".")[0] ?? "" }),
      }),
    },
    "a text may be a word that every object knows": {
      "one that trusts an object": () => ({
        find: (catalog, { id }) => catalog[id],
      }),
    },
    "a broken text throws, and never shows its code": {
      "one that shows it": ({ read }) => ({
        read: (text, fill) => {
          try {
            return read(text, fill);
          } catch {
            return text;
          }
        },
      }),
    },
    "a date is written as the language writes it": {
      "one that knows English only": ({ fill }) => ({
        fill: (place, asked) => fill(place, { ...asked, language: "en" }),
      }),
    },
    "a date is never shown as a program writes it": {
      "one that writes whatever comes": ({ read }) => ({
        fill: (place, { values }) => `${values[place]}`,
        read,
      }),
    },
    "a date follows the time zone of a page": {
      "one that knows its own only": () => ({
        choose: (asked) => ({ ...asked, timeZone: "UTC" }),
      }),
    },
    "two adapters know nothing of each other": {
      "one with a shelf for everybody": () => {
        const shelf = new Map<string, Catalog>();

        return { createShelf: () => shelf };
      },
    },
    "one adapter may be opened twice": {
      "one with a shelf for everybody": () => {
        const shelf = new Map<string, Catalog>();

        return { createShelf: () => shelf };
      },
    },
  };

describe.each(Object.entries(adapterLaws))("%s", (law, keep) => {
  test("a good adapter keeps it", () => {
    expect(() => {
      keep(build(createPieces()));
    }).not.toThrow();
  });

  const spoiled = Object.entries(broken).find(([title]) => title === law);

  test.each(Object.entries(spoiled?.[1] ?? {}))("%s does not", (_, spoil) => {
    const pieces = createPieces();

    expect(() => {
      keep(build({ ...pieces, ...spoil(pieces) }));
    }).toThrow();
  });
});
