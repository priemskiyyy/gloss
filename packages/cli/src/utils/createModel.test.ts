import type { Asked } from "src/types/Asked";
import type { Task } from "src/types/Task";
import { createModel } from "src/utils/createModel";
import { describeForms } from "src/utils/internal/describeForms";
import { describe, expect, test } from "vitest";

// The ones with many forms, or with rare ones.
const FORMS = "ar br cy ga gv kw lt lv mt sl uk".split(" ");

const ask = (id: string, more: Partial<Asked> = {}): Asked => ({
  id,
  text: id,
  form: null,
  note: null,
  files: ["Cart.tsx"],
  refused: null,
  ...more,
});

const TASK: Task = {
  from: "en",
  to: "uk",
  syntax: "icu",
  texts: [ask("Pay {sum} now", { note: "a button" }), ask("Open [verb]")],
};

const listen = async (answer: string, task: Partial<Task> = {}) => {
  const prompts: string[] = [];

  const model = createModel(async (prompt) => {
    prompts.push(prompt);

    return answer;
  });

  return { words: await model({ ...TASK, ...task }), prompt: prompts.join() };
};

describe("the question", () => {
  test("names the languages, the rules and the forms of a number", async () => {
    const { prompt } = await listen("{}");

    expect(prompt).toContain("from English (en) to Ukrainian (uk)");
    expect(prompt).toContain(
      "one (1, 21), few (2, 3, 22), many (0, 5, 11, 100), other (1.5)",
    );
    expect(prompt).toContain("ICU messages");
    expect(prompt).toContain('"note": "a button"');
    expect(prompt).not.toContain("refused");
    expect(prompt).not.toContain('"form"');
  });

  test("has an example for each form, in every language", () => {
    for (const language of FORMS) {
      expect(describeForms(language)).not.toContain("()");
    }

    expect(describeForms("cy")).toContain("many (6)");
  });

  test("says what was wrong the last time", async () => {
    const { prompt } = await listen("{}", {
      texts: [
        ask("Pay {sum}", {
          refused: { words: "Так", reasons: ["lost {sum}"] },
        }),
      ],
    });

    expect(prompt).toContain('"because" is what was wrong');
    expect(prompt).toContain('"refused": "Так"');
    expect(prompt).toContain('"lost {sum}"');
  });

  test("asks for one form of a number with i18next", async () => {
    const { prompt } = await listen("{}", {
      syntax: "i18next",
      texts: [ask("{{count}} days_few", { form: "few" })],
    });

    expect(prompt).toContain("{{name}}");
    expect(prompt).toContain('"form": "few"');
    expect(prompt).not.toContain("ICU");
  });
});

describe("the answer", () => {
  test("goes back to the ids", async () => {
    const { words } = await listen('{"1": "Оплатити {sum}", "2": "Відчинити"}');

    expect(words).toEqual({
      "Pay {sum} now": "Оплатити {sum}",
      "Open [verb]": "Відчинити",
    });
  });

  test("may have something around it, and gaps", async () => {
    const { words } = await listen(
      'Sure!\n```json\n{"2": "Відчинити", "1": null, "9": "Ні"}\n```\nAnything else?',
    );

    expect(words).toEqual({ "Open [verb]": "Відчинити" });
  });

  test("that is no JSON has no words in it", async () => {
    expect((await listen("I cannot help with that.")).words).toEqual({});
    expect((await listen("{1: Оплатити}")).words).toEqual({});
    expect((await listen('"1"')).words).toEqual({});
  });

  test("that was cut off, or has a mistake in it, gives what is whole", async () => {
    const { words } = await listen('{"1": "Оплатити \\"{sum}\\"", "2": "Відч');

    expect(words).toEqual({ "Pay {sum} now": 'Оплатити "{sum}"' });
    expect(
      (await listen('{"1": "Опла\nтити", "2": "Відчинити"}')).words,
    ).toEqual({ "Open [verb]": "Відчинити" });
  });

  test("may be inside of another object, and a note is no answer", async () => {
    expect(
      (await listen('{"translations": {"2": "Відчинити"}}')).words,
    ).toEqual({ "Open [verb]": "Відчинити" });
    expect(
      (await listen('{"2": "Відчинити", "notes": {"1": "a button"}}')).words,
    ).toEqual({ "Open [verb]": "Відчинити" });
    expect(
      (await listen('{"1": {"text": "Оплатити"}, "2": {"text": "Так"}}')).words,
    ).toEqual({});
    expect(
      (await listen('{"1": {"2": "a button"}, "2": "Відчинити"}')).words,
    ).toEqual({ "Open [verb]": "Відчинити" });
  });
});
