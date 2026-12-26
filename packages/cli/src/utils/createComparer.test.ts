import type { Adapter } from "@priemskiyyy/gloss";
import { i18next } from "@priemskiyyy/gloss-i18next";
import { lingui } from "@priemskiyyy/gloss-lingui";
import { createCodeJudge } from "src/utils/createCodeJudge";
import { createComparer } from "src/utils/createComparer";
import { describe, expect, test } from "vitest";

const NOTHING = new Map<string, string>();

// Most of them need more than the ten usual numbers, such as 101 in Slovenian.
const COUNTING =
  "uk ar br cy dsb fil ga gd gv he hi is ja kw lt lv mk mt pl ro sl sv".split(
    " ",
  );

/** What is wrong, and what is odd, with these words for a text. */
const compare = (
  text: string,
  words: string | { [form: string]: string },
  {
    adapter = () => lingui(),
    language = "uk",
    source = "en",
  }: { adapter?: () => Adapter; language?: string; source?: string } = {},
) => {
  const known = new Map(
    typeof words === "string"
      ? [["id", words]]
      : Object.entries(words).map(([form, one]) => [`id_${form}`, one]),
  );

  const project = {
    code: "",
    catalogs: "",
    source,
    adapter,
    syntax: adapter().syntax,
    hasKeys: true,
    model: undefined,
    batch: 100,
  };

  const message = { id: "id", text };

  const remarks =
    language === source
      ? createCodeJudge(project, NOTHING)(message)
      : createComparer(project, { language, catalog: known, forms: NOTHING })(
          message,
          known,
        );

  const list = (wanted: "wrong" | "odd") =>
    remarks.flatMap(({ kind, said }) => {
      if (kind !== wanted) {
        return [];
      }

      return [said];
    });

  return { wrong: list("wrong"), odd: list("odd") };
};

const say = (
  text: string,
  source: string,
  options: { adapter?: () => Adapter } = {},
) => compare(text, "", { ...options, source, language: source });

const i18 = { adapter: () => i18next() };
const FINE = { wrong: [], odd: [] };
const DAYS = "{n, plural, one {# day} other {# days}}";

describe("what is fine", () => {
  test.each([
    ["the values in another order", "Hello {name}", "{name}, привіт"],
    ["an apostrophe that is only one", "It's {name}", "Це {name}"],
    [
      "each arm and each form",
      "{sex, select, female {She} other {They}} sent {n, plural, one {# file} other {# files}}",
      "{sex, select, female {Вона надіслала} other {Вони надіслали}} {n, plural, one {# файл} few {# файли} many {# файлів} other {# файлу}}",
    ],
    [
      "a value that is only in one arm",
      "{role, select, guest {Hello} other {Hello {who}}}",
      "{role, select, guest {Привіт} other {Привіт, {who}}}",
    ],
    [
      "a number that has words of its own",
      DAYS,
      "{n, plural, =0 {Жодного дня} =1 {Один день} one {# день} few {# дні} many {# днів} other {# дня}}",
    ],
    [
      "a brace that people should see is no value",
      "Write '{n, number}' here",
      "Пишіть тут число",
    ],
    ["a tag around other words", "Read <a>the terms</a>", "<a>Умови</a> тут"],
    ["a line that breaks", "One<br/>Two", "Один<br/>Два"],
    [
      "a date and a time",
      "{at, date, short} {at, time}",
      "{at, time}, {at, date, short}",
    ],
    ["a text of words alone", "OK", "OK"],
  ])("%s", (_, text, words) => {
    expect(compare(text, words)).toEqual(FINE);
  });

  test("i18next: values, lists, dates and forms", () => {
    expect(compare("Hi {{- name}}", "Привіт {{name}}", i18)).toEqual(FINE);
    expect(
      compare(
        "{{names, list}} at {{at, datetime}}",
        "{{at, datetime}}: {{names, list}}",
        i18,
      ),
    ).toEqual(FINE);
    expect(
      compare(
        "{{count}} days for {{sum, currency(EUR)}}",
        {
          one: "{{count}} день за {{sum, currency(EUR)}}",
          few: "{{count}} дні за {{sum, currency(EUR)}}",
          many: "{{count}} днів за {{sum, currency(EUR)}}",
          other: "{{count}} дня за {{sum, currency(EUR)}}",
        },
        i18,
      ),
    ).toEqual(FINE);
  });

  test("a language with one form needs one", () => {
    expect(compare(DAYS, "{n}日", { language: "ja" })).toEqual({
      wrong: [],
      odd: ["shows {n} without its format"],
    });
    expect(
      compare(DAYS, "{n, plural, other {#日}}", { language: "ja" }),
    ).toEqual(FINE);
    expect(
      compare(
        "{{count}} days",
        { other: "{{count}}日" },
        { ...i18, language: "ja" },
      ),
    ).toEqual(FINE);
    expect(
      compare("{{count}} days", "{{count}}日", { ...i18, language: "ja" }),
    ).toEqual(FINE);
  });

  test("a number with words of its own needs no form", () => {
    expect(
      compare(DAYS, "{n, plural, =1 {Ein Tag} other {# Tage}}", {
        language: "de",
      }),
    ).toEqual(FINE);
  });

  test("the form that French has for a million is no loss", () => {
    expect(
      compare(DAYS, "{n, plural, one {# jour} other {# jours}}", {
        language: "fr",
      }),
    ).toEqual(FINE);
  });
});

describe("what other languages do in their own way", () => {
  test.each(["fa", "bn", "mr", "ar-EG", "ne", "my"])(
    "%s: a number in its own digits, and in ours",
    (language) => {
      expect(
        compare("Lessons: {n, number}", "{n, number} …", { language }),
      ).toEqual(FINE);
      expect(
        compare("Step {{count}}", "{{count}} …", { ...i18, language }).wrong,
      ).toEqual([]);
    },
  );

  test("a value that only chooses is no loss, where nobody ever sees it", () => {
    expect(
      compare(
        "{n, plural, one {Delete this file} other {Delete these files}}",
        "ファイルを削除",
        { language: "ja" },
      ),
    ).toEqual(FINE);
    expect(
      compare(
        "{sex, select, female {She left} other {They left}}",
        "Hän lähti",
        {
          language: "fi",
        },
      ),
    ).toEqual({ wrong: [], odd: ["says the same for every {sex}"] });
    expect(
      compare(
        "{n, plural, one {Delete this file} other {Delete these files}}",
        "Видалити файли",
      ),
    ).toEqual({ wrong: [], odd: ["says the same for every {n}"] });
  });

  test("a plural that shows no number may leave forms out", () => {
    const text =
      "{n, plural, one {Delete this file} other {Delete these files}}";

    expect(
      compare(text, "{n, plural, one {Usuń ten plik} other {Usuń te pliki}}", {
        language: "pl",
      }),
    ).toEqual({ wrong: [], odd: ['{n} has no form "few", "many"'] });
    expect(
      compare(
        `${text} ({n})`,
        "{n, plural, one {Usuń ten plik} other {Usuń te pliki}} ({n})",
        { language: "pl" },
      ).wrong,
    ).toEqual(['{n} has no form "few", "many"']);
  });

  test("Hebrew may say two like the others, and Slovenian may not", () => {
    expect(
      compare(DAYS, "{n, plural, one {יום אחד} other {# ימים}}", {
        language: "he",
      }),
    ).toEqual({ wrong: [], odd: ['{n} has no form "two"'] });
    expect(
      compare(DAYS, "{n, plural, one {# dan} other {# dni}}", {
        language: "sl",
      }).wrong,
    ).toEqual(['{n} has no form "two", "few"']);
  });

  test("a form is said for its first two numbers, whatever they are", () => {
    expect(
      compare(
        "{n, plural, one {a day ago} other {# days ago}}",
        "{n, plural, one {pred dnevom} two {pred # dnevoma} few {pred # dnevi} other {pred # dnevi}}",
        { language: "sl" },
      ).wrong,
    ).toEqual(["says 1 and 101 in the same words"]);
  });
});

describe("two numbers in a text", () => {
  const text = "{{count}} of {{total, number}} files";

  test("one of them is lost in one form", () => {
    expect(
      compare(
        text,
        {
          one: "{{count}} файл із {{total, number}}",
          few: "{{count}} файли",
          many: "{{count}} файлів із {{total, number}}",
          other: "{{count}} файлу із {{total, number}}",
        },
        i18,
      ).wrong,
    ).toEqual(["lost {total} with 2"]);
  });

  test("one of them is there twice, and the other one is not", () => {
    expect(
      compare(
        "{sex, select, other {{n, number} of {all, number}}}",
        "{sex, select, other {{n, number} із {n, number}}} {all, plural, other {}}",
      ).wrong,
    ).toEqual(["lost {all}"]);
  });

  test("one of three is lost with every number, and not with some of them", () => {
    expect(
      compare(
        "{a, number}, {b, number} and {c, number}",
        "{a, number}, {b, number} і {b, number}",
      ).wrong,
    ).toEqual(["lost {c}"]);
  });

  test("a number is never tried next to itself, in no language", () => {
    for (const language of COUNTING) {
      for (const [lost, words] of [
        ["b", "{a, number} / {a, number}"],
        ["a", "{b, number} / {b, number}"],
      ]) {
        expect(
          compare("{a, number} of {b, number}", words ?? "", { language })
            .wrong,
          language,
        ).toEqual([`lost {${lost}}`]);
      }
    }
  });

  test("each may have a word of its own for one", () => {
    expect(
      compare(
        "{a, plural, one {a day} other {# days}} in {b, plural, one {a year} other {# years}}",
        "{a, plural, =1 {день} one {# день} few {# дні} many {# днів} other {# дня}} на {b, plural, =1 {рік} one {# рік} few {# роки} many {# років} other {# року}}",
      ),
    ).toEqual(FINE);
  });

  test("two numbers that sound the same are found next to another one", () => {
    expect(
      compare(
        "{a, plural, one {a day} other {# days}} in {b, number}",
        "{a, plural, one {день} few {# дні} many {# днів} other {# дня}} на {b, number}",
      ).wrong,
    ).toEqual(["says 1 and 21 in the same words"]);
  });
});

describe("values", () => {
  test("i18next: a date without its format would show as code", () => {
    expect(
      compare("Paid {{at, datetime}}", "Сплачено {{at}}", i18),
    ).toMatchObject({
      wrong: [expect.stringContaining("is broken")],
      odd: ["shows {at} without its format"],
    });
  });

  test("one that is lost, and one that nobody knows", () => {
    expect(compare("Pay {sum}", "Сплатити {suma}").wrong).toEqual([
      "does not know {suma}",
      "lost {sum}",
    ]);
  });

  test("a date that is lost", () => {
    expect(compare("Paid on {at, date, long}", "Сплачено").wrong).toEqual([
      "lost {at}",
    ]);
  });

  test("an apostrophe that switches one off", () => {
    expect(compare("It is {name}", "Це '{name}'").wrong).toEqual([
      "lost {name}",
      "shows a brace. An apostrophe before { switches it off",
    ]);
  });

  test("one that is lost with some numbers only", () => {
    const text =
      "{n, plural, one {{name} has # file} other {{name} has # files}}";

    expect(
      compare(
        text,
        "{n, plural, one {{name} має # файл} few {{name} має # файли} many {# файлів} other {{name} має # файлу}}",
      ).wrong,
    ).toEqual(["lost {name} with 0"]);
    expect(
      compare(
        "{{name}} has {{count}} files",
        {
          one: "{{count}} файл",
          few: "{{name}} має {{count}} файли",
          many: "{{name}} має {{count}} файлів",
          other: "{{name}} має {{count}} файлу",
        },
        i18,
      ).wrong,
    ).toEqual(["lost {name} with 1"]);
  });

  test("a number may have a word of its own in one form", () => {
    expect(
      compare(
        DAYS,
        "{n, plural, =1 {день} one {# день} few {# дні} many {# днів} other {# дня}}",
      ),
    ).toEqual(FINE);
  });

  test("a number that people never see", () => {
    expect(
      compare(DAYS, "{n, plural, one {день} few {дні} many {днів} other {дня}}")
        .wrong,
    ).toEqual(["lost {n}"]);
  });

  test("a value that is shown as the code writes it", () => {
    expect(
      compare("{role, select, OWNER {Owner} other {Member}}", "Роль: {role}"),
    ).toEqual({ wrong: ["shows {role} as the code writes it"], odd: [] });
  });

  test("a value without its format, and one that counts where the code only shows", () => {
    expect(compare("{n, number}", "Разом {n}")).toEqual({
      wrong: [],
      odd: ["shows {n} without its format"],
    });
    expect(
      compare(
        "Lessons: {n}",
        "{n, plural, one {# урок} few {# уроки} many {# уроків} other {# уроку}}",
      ),
    ).toEqual({
      wrong: [],
      odd: [
        "counts {n}, and the code only shows it. Does it always hand over a number?",
      ],
    });
  });
});

describe("tags", () => {
  test("one that is lost, new, empty, or not closed", () => {
    expect(compare("<b>{name}</b>", "ім'я").wrong).toEqual([
      "lost <b>",
      "lost {name}",
    ]);
    expect(compare("Hi", "<b>Привіт").wrong).toEqual([
      "does not know <b>",
      "a tag does not begin or does not end",
    ]);
    expect(compare("Read <a>it</a>", "Читати <a></a>").wrong).toEqual([
      "nothing stands in <a>",
    ]);
  });
});

describe("forms of a number", () => {
  test("only copied from the source", () => {
    expect(compare(DAYS, "{n, plural, one {# день} other {# днів}}")).toEqual({
      wrong: ['{n} has no form "few", "many"'],
      odd: [],
    });
  });

  test("with more than the source, the last one may cover the rest", () => {
    expect(
      compare(DAYS, "{n, plural, one {# день} few {# дні} other {# днів}}"),
    ).toEqual({ wrong: [], odd: ['{n} has no form "many"'] });
  });

  test("none at all", () => {
    expect(compare(DAYS, "Днів: {n}")).toEqual({
      wrong: [],
      odd: ["says every {n} with the same form"],
    });
  });

  test("1st and 2nd have rules of their own, and nobody asks for them", () => {
    expect(
      compare(
        "{n, selectordinal, one {#st} two {#nd} few {#rd} other {#th}} place",
        "{n, selectordinal, few {#-є} other {#-е}} місце",
      ),
    ).toEqual(FINE);
  });

  test("i18next has them in its ids, and one text for all is only odd", () => {
    expect(compare("Step {{count}}", "Крок {{count}}", i18)).toEqual({
      wrong: [],
      odd: ["says every number with the same form"],
    });
  });

  // `one` stands for 1, 21 and 31 in Ukrainian, and for 0 and 1 in French.
  test("two numbers that people cannot tell apart", () => {
    const text = "{n, plural, one {a day ago} other {# days ago}}";

    expect(
      compare(
        text,
        "{n, plural, one {день тому} few {# дні тому} many {# днів тому} other {# дня тому}}",
      ).wrong,
    ).toEqual(["says 1 and 21 in the same words"]);
    expect(
      compare(
        text,
        "{n, plural, one {il y a un jour} other {il y a # jours}}",
        {
          language: "fr",
        },
      ).wrong,
    ).toEqual(["says 0 and 1 in the same words"]);
    expect(
      compare(
        "{n, plural, one {Item} other {Items}} ({n})",
        "{n, plural, one {Товар} few {Товари} many {Товарів} other {Товару}} ({n})",
      ),
    ).toEqual(FINE);
  });

  test("a text may say many numbers in the same words, when it means it", () => {
    const text = "{n, plural, one {# message} other {Many messages}}";

    expect(say(text, "en")).toEqual(FINE);
    expect(
      compare(
        text,
        "{n, plural, one {# лист} few {Кілька листів} many {Багато листів} other {Багато листів}}",
      ),
    ).toEqual(FINE);
    expect(
      compare(
        "{n, plural, =0 {Nobody} =1 {Nobody else} other {# people}}",
        "{n, plural, =0 {Нікого} =1 {Нікого} one {# людина} few {# людини} many {# людей} other {# людини}}",
      ),
    ).toEqual(FINE);
  });
});

describe("arms of a select", () => {
  test("one that somebody translated, and one that is lost", () => {
    const text = "{sex, select, female {She} other {They}}";

    expect(
      compare(text, "{sex, select, жінка {Вона} other {Вони}}").wrong,
    ).toEqual([
      'the code knows no "жінка" for {sex}. Names in a select are not translated',
    ]);
    expect(compare(text, "{sex, select, other {Вони}}")).toEqual({
      wrong: [],
      odd: ['{sex} has no arm "female"'],
    });
  });

  test("a value that only one of them lost", () => {
    const text =
      "{sex, select, female {She paid {sum}} other {They paid {sum}}}";

    expect(
      compare(text, "{sex, select, female {Вона сплатила {sum}} other {Вони}}")
        .wrong,
    ).toEqual(["lost {sum} with other"]);
    expect(
      compare(text, "{sex, select, female {Вона} other {Вони сплатили {sum}}}")
        .wrong,
    ).toEqual(["lost {sum} with female"]);
  });

  test("a value and a number that only one of them lost", () => {
    const text =
      "{sex, select, female {She: } other {They: }}{n, plural, one {# file} other {# files}} of {name}";

    const forms =
      "{n, plural, one {# файл} few {# файли} many {# файлів} other {# файлу}}";

    expect(
      compare(
        text,
        `{sex, select, female {Вона: ${forms} від {name}} other {Вони: файли від {name}}}`,
      ).wrong,
    ).toEqual(["lost {n} with other"]);
    expect(
      compare(
        text,
        `{sex, select, female {Вона: ${forms} від {name}} other {{n, plural, one {# файл} few {# файли} many {# файлів від {name}} other {# файлу}}}}`,
      ).wrong,
    ).toEqual(["lost {name} with other and 1"]);
  });

  test("a value that nobody knows is told once", () => {
    expect(
      compare("Hi", "{sex, select, female {Вона} other {Вони}}").wrong,
    ).toEqual(["does not know {sex}"]);
  });

  test("a value that nobody chooses by in the code", () => {
    expect(
      compare("Hi {name}", "{name, select, Anna {Анно} other {{name}}}, привіт")
        .wrong,
    ).toEqual([
      'the code knows no "Anna", "other" for {name}. Names in a select are not translated',
    ]);
  });
});

describe("a broken text", () => {
  test("is told with the reason", () => {
    expect(compare("Hello {name}", "Привіт {name").wrong).toEqual([
      "is broken: Unexpected message end at line 1 col 13",
    ]);
    expect(compare("Hello {{name}}", "Привіт {{name", i18).wrong).toEqual([
      "is broken: A {{ or a }} stands alone",
    ]);
  });

  test("in the code is told there, and not for each language", () => {
    expect(say("Hello {name", "en").wrong).toEqual([
      "is broken: Unexpected message end at line 1 col 12",
    ]);
    expect(compare("Hello {name", "Привіт {name}")).toEqual(FINE);
    expect(say("{n, spellout}", "en").wrong).toEqual([
      "is broken: The value of {n} does not fit spellout",
    ]);
    expect(compare("{n, spellout}", "{n, spellout}")).toEqual(FINE);
  });
});

describe("the texts in the code", () => {
  test("a sign of HTML is shown as it stands", () => {
    expect(say("Don&apos;t", "en")).toEqual({
      wrong: [],
      odd: ["it shows a sign of HTML: &apos;"],
    });
  });

  test("a value that an apostrophe switched off is told, and a brace on purpose is not", () => {
    expect(say("Write to '{ email }' now", "en")).toEqual({
      wrong: [],
      odd: [
        "shows { email } as it stands, and no value. An apostrophe before { switches it off",
      ],
    });
    expect(say("Hello {name}", "en", i18)).toEqual({
      wrong: [],
      odd: ["shows {name} as it stands, and no value. It is {{name}} here"],
    });

    expect(say("Type '{{name}}', or '{' and '}' {name}", "en")).toEqual(FINE);
    expect(say("Hello {{name}}", "en", i18)).toEqual(FINE);
  });

  test("a tag that only begins or only ends is missing for whoever reads it", () => {
    for (const text of ["Paste it before </body>", "Write <name> there"]) {
      expect(say(text, "en")).toEqual({
        wrong: [
          "a tag does not begin or does not end. To show one, pass it as a value",
        ],
        odd: [],
      });
    }

    expect(say("Read the <b>terms</b>, 1 < 2", "en")).toEqual(FINE);
  });

  test("may lack a form", () => {
    expect(say("{n, plural, other {# days}}", "en")).toEqual({
      wrong: [],
      odd: ['{n} has no form "one"'],
    });
  });

  test("may say two numbers in the same words", () => {
    expect(
      say(
        "{n, plural, one {день тому} few {# дні тому} many {# днів тому} other {# дня тому}}",
        "uk",
      ).wrong,
    ).toEqual(["says 1 and 21 in the same words"]);
  });
});

test("a tag and a value may be named in every alphabet", () => {
  const text = "Read the <умови>terms</умови>, {імʼя}";

  expect(compare(text, "Читай <умови>умови</умови>, {імʼя}")).toEqual(FINE);
  expect(compare(text, "Читай умови, {імʼя}").wrong).toEqual(["lost <умови>"]);
  expect(compare(text, "Читай <умови>умови</умови>").wrong).toEqual([
    "lost {імʼя}",
  ]);
});

test("a date without a style is refused, as an app would show the source", () => {
  expect(compare("Paid {at, date}", "Сплачено {at}").wrong).toEqual([
    "is broken: {at} is a date, and the text does not say so",
  ]);
});

describe("what only looks odd", () => {
  test("the sign that JavaScript writes in front of a value", () => {
    const odd = 'has a "$" or a "%" in front of a value, and the text has none';

    expect(compare("Hello {name}", "Привіт, ${name}").odd).toEqual([odd]);
    expect(compare("Hello {name}", "Привіт, %{name}").odd).toEqual([odd]);
    expect(compare("Hello {{name}}", "Привіт, ${{name}}", i18).odd).toEqual([
      odd,
    ]);
    expect(compare("Pay ${sum}", "Сплатити ${sum}")).toEqual(FINE);
  });

  test("other spaces, and a text that is still the source", () => {
    expect(compare("Total: ", "Разом:").odd).toEqual([
      "begins or ends with other spaces than the text",
    ]);
    expect(compare("Pay the whole sum", "Pay the whole sum").odd).toEqual([
      "is still the text itself",
    ]);
    expect(
      compare("Pay the whole sum", "Pay the whole sum", { language: "en-GB" }),
    ).toEqual(FINE);
  });
});
