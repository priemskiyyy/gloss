import type { Message } from "src/types/Message";
import type { AdapterFixture } from "src/types/testing/AdapterFixture";
import type { Values } from "src/types/Values";
import { expect } from "vitest";

type Law = (fixture: Omit<AdapterFixture, "name">) => void;

/** A session that is asked with less ceremony. */
const open = ({ create }: Pick<AdapterFixture, "create">) => {
  const { load, format } = create().open({ source: "en" });

  return {
    load,
    say: (
      message: Message,
      values: Values,
      language: string,
      timeZone?: string,
    ) => format(message, values, language, { timeZone }),
  };
};

// Whatever a person can type, and whatever the two libraries read as code.
const ODD = "<b>{{x}} {y} & $t(z) '{' '' # | \\u0041 $& </b>";

/** What every adapter keeps. */
export const adapterLaws = {
  "a text of the source needs no file": ({ create, write }) => {
    const { say } = open({ create });
    const message = { id: "a", text: write.hello("Hello") };

    expect(say(message, { name: "Ada" }, "en")).toBe("Hello Ada");
  },

  "a translation wins, and what is missing is said in the source": ({
    create,
    write,
  }) => {
    const { load, say } = open({ create });

    load("de", { a: write.hello("Hallo") });

    expect(
      say({ id: "a", text: write.hello("Hello") }, { name: "Ada" }, "de"),
    ).toBe("Hallo Ada");
    expect(say({ id: "b", text: "Not yet" }, {}, "de")).toBe("Not yet");
  },

  "Ukrainian counts in four ways": ({ create, write }) => {
    const { load, say } = open({ create });

    load("uk", write.days.uk);

    const said = [1, 2, 5, 11, 21, 22, 1.5].map((count) =>
      say({ id: "days", text: write.days.text }, { count }, "uk"),
    );

    expect(said.map((words) => words.replace(",", "."))).toEqual([
      "1 день",
      "2 дні",
      "5 днів",
      "11 днів",
      "21 день",
      "22 дні",
      "1.5 дня",
    ]);
  },

  "a form that is missing never leaves an empty place": ({ create, write }) => {
    const { load, say } = open({ create });

    load("uk", write.days.withoutMany);

    const trySaying = () => {
      try {
        return say({ id: "days", text: write.days.text }, { count: 5 }, "uk");
      } catch {
        return "it throws";
      }
    };

    // Both are fine: another form, or an error that lets Gloss show the source.
    expect(trySaying()).toMatch(/^(it throws|5 \S+)$/);
  },

  "two languages at once do not meet": ({ create }) => {
    const { load, say } = open({ create });

    load("de", { x: "Eins" });
    load("uk", { x: "Один" });

    const said = ["de", "uk", "de", "en"].map((language) =>
      say({ id: "x", text: "One" }, {}, language),
    );

    expect(said).toEqual(["Eins", "Один", "Eins", "One"]);
  },

  "a second file of a language wins": ({ create }) => {
    const { load, say } = open({ create });

    load("de", { x: "Eins" });
    say({ id: "x", text: "One" }, {}, "de");
    load("de", { x: "Zwei" });

    expect(say({ id: "x", text: "One" }, {}, "de")).toBe("Zwei");
  },

  "a value is text and never code": ({ create, write }) => {
    const { load, say } = open({ create });
    const message = { id: "a", text: write.hello("Hello") };

    load("de", { a: write.hello("Hallo") });

    expect(say(message, { name: ODD }, "en")).toBe(`Hello ${ODD}`);
    expect(say(message, { name: ODD }, "de")).toBe(`Hallo ${ODD}`);
  },

  "zero and an empty word are values too": ({ create, write }) => {
    const { load, say } = open({ create });
    const message = { id: "a", text: write.hello("Hello") };

    load("de", { a: write.hello("Hallo") });

    for (const name of [0, ""]) {
      expect(say(message, { name }, "en")).toBe(`Hello ${name}`);
      expect(say(message, { name }, "de")).toBe(`Hallo ${name}`);
    }
  },

  "a value may be called whatever the library calls its options": ({
    create,
    write,
  }) => {
    const { say } = open({ create });
    const message = { id: "a", text: write.hello("Hello") };

    const others = {
      lng: "uk",
      locale: "uk",
      defaultValue: "wrong",
      count: 5,
      context: "wrong",
      ns: "wrong",
      message: "wrong",
      id: "wrong",
    };

    expect(say(message, { ...others, name: "Ada" }, "en")).toBe("Hello Ada");
  },

  "a value that is forgotten throws, and leaves no empty place": ({
    create,
    write,
  }) => {
    const { load, say } = open({ create });
    const message = { id: "a", text: write.hello("Hello") };

    load("de", { a: write.hello("Hallo") });

    for (const language of ["en", "de"]) {
      // First with a name, as an adapter must not remember the value of the last call.
      expect(say(message, { name: "Ada" }, language)).toContain("Ada");

      for (const values of [{}, { name: undefined }, { name: null }]) {
        expect(() => say(message, values, language)).toThrow();
      }
    }
  },

  "an id may be a whole sentence with dots, colons and line breaks": ({
    create,
  }) => {
    const { load, say } = open({ create });
    const id = "Yes: go. Now!\nOr later…";

    load("de", { [id]: "Ja" });

    expect(say({ id, text: id }, {}, "de")).toBe("Ja");
  },

  "a text may be a word that every object knows": ({ create }) => {
    const { load, say } = open({ create });

    load("de", { x: "Eins" });

    for (const text of ["constructor", "toString", "__proto__", "valueOf"]) {
      expect(say({ id: text, text }, {}, "de")).toBe(text);
    }
  },

  "a broken text throws, and never shows its code": ({ create, write }) => {
    const message = { id: "a", text: write.hello("Hello") };

    for (const broken of write.broken) {
      const { load, say } = open({ create });

      load("de", { a: broken });

      expect(() => say(message, { name: "Ada" }, "de"), broken).toThrow();
      expect(
        () => say({ id: "b", text: broken }, { name: "Ada" }, "en"),
        broken,
      ).toThrow();
    }
  },

  "a date is written as the language writes it": ({ create, write }) => {
    const { load, say } = open({ create });
    const at = new Date(Date.UTC(2027, 0, 10, 12));
    // Not Ukrainian: it writes a short date as German does.
    const languages = ["en", "de", "ja"];

    for (const language of languages) {
      load(language, { at: write.moment });
    }

    const said = languages.map((language) =>
      say({ id: "at", text: write.moment }, { at }, language, "UTC"),
    );

    expect(new Set(said).size).toBe(languages.length);
  },

  "a date is never shown as a program writes it": ({ create, write }) => {
    const { load, say } = open({ create });
    const message = { id: "a", text: write.hello("Hello") };

    load("de", { a: write.hello("Hallo") });

    const trySaying = (language: string) => {
      try {
        return say(message, { name: new Date(0) }, language);
      } catch {
        return "it throws";
      }
    };

    // Both are fine: a date for people, or an error that lets Gloss show the source.
    expect(trySaying("en")).not.toMatch(/GMT|T00/);
    expect(trySaying("de")).not.toMatch(/GMT|T00/);
  },

  "a date follows the time zone of a page": ({ create, write }) => {
    const { say } = open({ create });
    const message = { id: "at", text: write.moment };
    const at = new Date(Date.UTC(2027, 0, 10, 12));
    const [west, east] = ["Pacific/Pago_Pago", "Pacific/Kiritimati"];

    // It is still the 10th in Pago Pago, and the 11th already on Kiritimati.
    expect(say(message, { at }, "en", west)).toMatch(/\b10\b/);
    expect(say(message, { at }, "en", east)).toMatch(/\b11\b/);
    expect(say(message, { at }, "en", west)).toMatch(/\b10\b/);
  },

  "two adapters know nothing of each other": ({ create }) => {
    const [one, two] = [open({ create }), open({ create })];

    one.load("de", { a: "Ja" });

    expect(two.say({ id: "a", text: "Yes" }, {}, "de")).toBe("Yes");
  },

  "one adapter may be opened twice": ({ create }) => {
    const adapter = create();
    const reuse = () => open({ create: () => adapter });
    const [one, two] = [reuse(), reuse()];

    one.load("de", { a: "Ja" });

    expect(two.say({ id: "a", text: "Yes" }, {}, "de")).toBe("Yes");
  },
} satisfies { [law: string]: Law };
