import { setTimeout as wait } from "node:timers/promises";
import { createGate } from "src/laws/createGate.fixture";
import { createStore } from "src/laws/createStore.fixture";
import { loosen } from "src/laws/loosen.fixture";
import { createMockAdapter } from "src/mock/createMockAdapter";
import { every } from "src/testing/every";
import type { Catalog } from "src/types/Catalog";
import type { Wanted } from "src/types/Wanted";
import { Gloss } from "src/utils/Gloss";
import type { GlossError } from "src/utils/GlossError";
import { afterEach, describe, expect, test, vi } from "vitest";

const uk: Catalog = {
  "Hello {name}": "Привіт {name}",
  Open: "Відчинено",
  "Open [verb]": "Відчинити",
  "Read <link>terms of {name}</link>": "Умови <link>{name}</link> тут",
  "Bye {name}": "Бувай {name",
  "See you": "Побачимось",
  Later: "",
};

const listen = () => {
  const errors: GlossError[] = [];

  return {
    errors,
    onError: (error: GlossError) => {
      errors.push(error);
    },
    say: () =>
      errors.map(({ code, text, language }) =>
        [code, language, text].filter((part) => part !== null).join(" "),
      ),
  };
};

const createApp = (more: object = {}) => {
  const heard = listen();

  const gloss = new Gloss({
    source: "en",
    adapter: createMockAdapter().adapter,
    languages: { uk: () => Promise.resolve(uk), "pt-BR": {} },
    onError: heard.onError,
    ...more,
  });

  return { gloss, ...heard };
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("words", () => {
  test("a text finds its translation, and a word may mean two things", async () => {
    const { t } = await createApp().gloss.in("uk");

    expect(t("Hello {name}", { name: "Ada" })).toBe("Привіт Ada");
    expect(t("Open")).toBe("Відчинено");
    expect(t.as("verb", "Open")).toBe("Відчинити");
    expect(t.as("bank", "Hello {name}", { name: "Ada" })).toBe("Hello Ada");
  });

  test("i18next keeps the forms of a text apart, and it is translated all the same", async () => {
    const { gloss, say } = createApp({
      adapter: { ...createMockAdapter().adapter, syntax: "i18next" },
      languages: { uk: { days_few: "дні", days_other: "дня" } },
    });

    const { t } = await gloss.in("uk");

    t("days");
    t("hours");
    expect(say()).toEqual(["text-missing uk hours"]);
  });

  test("with keys", async () => {
    const gloss = new Gloss({
      source: "en",
      keys: true,
      adapter: createMockAdapter().adapter,
      languages: {
        uk: { "Cart.hi": "Привіт {name}", "Cart.open": "Відкрити" },
      },
    });

    const { t } = await gloss.in("uk");

    expect(t("Cart.hi", "Hello {name}", { name: "Ada" })).toBe("Привіт Ada");
    expect(t("Cart.open", "Open")).toBe("Відкрити");
    expect(gloss.t("Cart.open", "Open")).toBe("Open");
  });

  test("a missing text is said in the source, and told once", async () => {
    const { gloss, say } = createApp();
    const { t } = await gloss.in("uk");

    expect([t("Later"), t("Later"), t("New")]).toEqual([
      "Later",
      "Later",
      "New",
    ]);
    expect(say()).toEqual(["text-missing uk Later", "text-missing uk New"]);
  });

  test("the source may have a file of its own", async () => {
    const { gloss, say } = createApp({
      languages: { en: { Open: "Open now" }, uk: {} },
    });

    expect(gloss.t("Open")).toBe("Open now");
    expect((await gloss.in("uk")).t("Open")).toBe("Open now");
    expect(gloss.language.all.map(({ id }) => id)).toEqual(["en", "uk"]);
    expect(say()).toEqual(["text-missing uk Open"]);
  });

  test("native is what the adapter opened", async () => {
    const { gloss } = createApp();

    await gloss.in("uk");

    expect(gloss.native.get("uk")).toHaveProperty("Open", "Відчинено");
  });
});

describe("nobody ever sees code", () => {
  const sayBroken = async (words: string) => {
    const { gloss, say } = createApp({ languages: { uk: { Go: words } } });
    const { t } = await gloss.in("uk");

    return [t("Go"), ...say()];
  };

  test.each([
    ["{name", "a brace that is never closed"],
    ["{name}", "a value that nobody passed"],
    ["Геть</b>", "a tag that never begins"],
    ["<b>Геть", "a tag that never ends"],
    ["<b><i>Геть</b></i>", "tags that cross"],
    ["<b><i>Геть</b>", "a tag that never ends in one that does"],
    ["<b></b>", "nothing but a tag"],
    ["<b> \u200B\u00AD</b>", "a tag around it"],
    ["Уперед&nbsp;&amp; далі", "a word of HTML"],
    ["П&#39;ять", "a number of HTML"],
    ["П&#x27;ять", "a number of HTML with letters"],
  ])("%s, %s: the source is shown", async (words) => {
    expect(await sayBroken(words)).toEqual(["Go", "text-broken uk Go"]);
  });

  test("a space that nobody sees is no translation", async () => {
    expect(await sayBroken("\u200B")).toEqual(["Go", "text-missing uk Go"]);
  });

  test("a tag that the code does not know is only its words", async () => {
    expect(await sayBroken('Іди <a href="/x">геть</a>')).toEqual(["Іди геть"]);
    expect(await sayBroken("<b>Геть</b>")).toEqual(["Геть"]);
  });

  test("what the source shows on purpose excuses the same in a translation, and nothing else", async () => {
    const { gloss, say } = createApp({
      adapter: {
        name: "quoting",
        syntax: "icu",
        open: () => {
          const known = new Map<string, Catalog>();

          return {
            native: null,
            load: (language: string, all: Catalog) => {
              known.set(language, all);
            },
            format: (
              { id, text }: { id: string; text: string },
              _: unknown,
              language: string,
            ) => known.get(language)?.[id] ?? text,
          };
        },
      },
      languages: {
        uk: {
          "Write {x}": "Пиши {x}",
          "Open {x}": "Відкрий {x} {count",
          "Go > on": "Іди < далі >",
          "Write &amp; for R&D; go": "Пиши &amp; для R&D; далі",
        },
      },
    });

    const { t } = loosen(await gloss.in("uk"));
    const b = (words: string) => words;

    expect(t("Write {x}")).toBe("Пиши {x}");
    expect(t("Open {x}")).toBe("Open {x}");
    expect(t("Go > on", { b })).toBe("Іди < далі >");
    expect(t("Write &amp; for R&D; go")).toBe("Пиши &amp; для R&D; далі");
    expect(say()).toEqual(["text-broken uk Open {x}"]);
  });

  test("a tag that lost its words is an empty place too", async () => {
    const link = (words: string) => `[${words}]`;

    const { gloss, say, errors } = createApp({
      languages: {
        uk: {
          "See <link>it</link>": "Дивись <link></link>",
          "<link/>": "<link/>",
        },
      },
    });

    const { t } = await gloss.in("uk");

    expect(t("See <link>it</link>", { link })).toBe("See [it]");
    expect(t("<link/>", { link })).toBe("[]");
    expect(say()).toEqual(["text-broken uk See <link>it</link>"]);
    expect(errors[0]?.message).toContain("nothing stands in <link>");
  });

  test("the reason is told, and never a value", async () => {
    const { gloss, errors } = createApp();
    const { t } = await gloss.in("uk");

    expect(t("Bye {name}", { name: "Ada" })).toBe("Bye Ada");
    expect(errors).toMatchObject([
      { code: "text-broken", language: "uk", text: "Bye {name}" },
    ]);
    expect(errors[0]?.cause).toBeInstanceOf(Error);
    expect(`${errors[0]?.message}`).not.toContain("Ada");
  });

  test("a value may look like code", async () => {
    const { t } = await createApp().gloss.in("uk");
    const name = "<b>{x}</b> </link> { &amp;";

    expect(t("Hello {name}", { name })).toBe(`Привіт ${name}`);
    expect(
      t("Read <link>terms of {name}</link>", {
        name,
        link: (words) => `[${words}]`,
      }),
    ).toBe(`Умови [${name}] тут`);
  });

  test("a value cannot bring the marks of Gloss", () => {
    const { t } = createApp().gloss;

    expect(t("Hello {name}", { name: "\uFDD0<b>\uFDD1" })).toBe("Hello <b>");
  });

  test("a translation cannot bring the marks of Gloss either", async () => {
    const { gloss, say } = createApp({
      languages: { uk: { Open: "\uFDD0Відчинено\uFDD1" } },
    });

    const { t } = await gloss.in("uk");

    expect(t("Open")).toBe("Open");
    expect(say()).toEqual(["text-broken uk Open"]);
  });

  test.each([
    undefined,
    null,
    Number.NaN,
    { a: 1 },
    new Date(Number.NaN),
    [{}],
  ])("a value like %o is told, and the rest is shown", async (name) => {
    const { gloss, say, errors } = createApp();
    const { t } = loosen(await gloss.in("uk"));

    expect(t("Hello {name}", { name })).toBe("Hello ");
    expect(say()).toEqual(["value-wrong uk Hello {name}"]);
    expect(errors[0]?.message).toContain("name");
  });

  test("true, a large number and a list can be said", () => {
    const { t } = loosen(createApp().gloss);

    expect(t("Hello {name}", { name: true })).toBe("Hello true");
    expect(t("Hello {name}", { name: 5n })).toBe("Hello 5");
    expect(t("Hello {name}", { name: ["a", "b"] })).toBe("Hello a,b");
  });

  test("when even the source is broken there are still words", () => {
    const { gloss, say } = createApp();
    const { t } = loosen(gloss);

    expect(t("{n, plural, one {# day} other {# days}}", { n: 2 })).toBe(
      "2 days",
    );
    expect(say()).toEqual([
      "text-broken en {n, plural, one {# day} other {# days}}",
    ]);
  });

  test("whoever listens cannot break the app", async () => {
    const complain = vi.spyOn(console, "error").mockImplementation(() => {});

    const failNow = () => {
      throw new Error("now");
    };

    const failLater = () => Promise.reject(new Error("later"));

    for (const onError of [failNow, failLater]) {
      const { gloss } = createApp({ onError });

      expect((await gloss.in("uk")).t("Later")).toBe("Later");
      await Promise.resolve();
    }

    expect(complain).toHaveBeenCalledTimes(2);
  });

  test("without a listener nothing is told", async () => {
    const { gloss } = createApp({ onError: undefined });

    expect((await gloss.in("uk")).t("Later")).toBe("Later");
  });
});

describe("an object of a server", () => {
  test("what the text does not ask for is nobody's business", async () => {
    const { gloss, say } = createApp();
    const { t } = loosen(await gloss.in("uk"));
    const user = { name: "Ada", avatar: null, save: () => {} };

    expect(t("Hello {name}", user)).toBe("Привіт Ada");
    expect(t("Hello {name}", { avatar: null })).toBe("Hello ");
    expect(say()).toEqual([
      "text-broken uk Hello {name}",
      "text-broken en Hello {name}",
    ]);
  });

  test("an object of a class is read as the types read it", async () => {
    class User {
      #name = "Ada";

      get name() {
        return this.#name;
      }
    }

    const { t } = await createApp().gloss.in("uk");

    expect(t("Hello {name}", new User())).toBe("Привіт Ada");
    expect(loosen(createApp().gloss).t("Go {toString}", {})).toBe("Go ");
    expect(loosen(createApp().gloss).t("Go <toString>on</toString>", {})).toBe(
      "Go on",
    );
  });

  test.each([null, "Ada", 5])("%j instead of values", (values) => {
    const { t } = loosen(createApp().gloss);

    expect(t("Open", values)).toBe("Open");
    expect(t("Hello {name}", values)).toBe("Hello ");
  });
});

describe("names in other alphabets", () => {
  test("a value between the signs of a tag is no name", () => {
    const { gloss, say } = createApp();

    expect(gloss.t("{name} <{email}>", { name: "Ada", email: "ada" })).toBe(
      "Ada <ada>",
    );
    expect(gloss.t("Close it with </{tag}>", { tag: "b" })).toBe(
      "Close it with </b>",
    );
    expect(say()).toEqual([]);
  });

  test("a tag and a value may be called as you like", async () => {
    const { gloss, say } = createApp({
      languages: {
        uk: { "Read <умови>terms</умови>, {імʼя}": "<умови>{імʼя}</умови>" },
      },
    });

    const values = { умови: (words: string) => `[${words}]`, імʼя: "Ада" };
    const { t } = await gloss.in("uk");

    expect(t("Read <умови>terms</умови>, {імʼя}", values)).toBe("[Ада]");
    expect(gloss.t("Read <умови>terms</умови>, {імʼя}", values)).toBe(
      "Read [terms], Ада",
    );
    expect(say()).toEqual([]);
  });
});

describe("tags", () => {
  test("outside of React a tag is a function that gives a string", () => {
    const { t } = createApp().gloss;

    expect(
      t("See <b>{name}</b>, <b>all</b> <i>of <i>it</i></i><br/>", {
        name: "Ada",
        b: (words) => `*${words}*`,
        i: (words) => `_${words}_`,
        br: () => "\n",
      }),
    ).toBe("See *Ada*, *all* _of _it__\n");
  });

  test("a tag that gives no string is only its words, and that is told", () => {
    const { gloss, say } = createApp();

    expect(
      loosen(gloss).t("Read <b>it</b>", { b: () => ({ type: "b" }) }),
    ).toBe("Read it");
    expect(say()).toEqual(["value-wrong en Read <b>it</b>"]);
  });

  test("render hands over the pieces", () => {
    const { gloss } = createApp();
    const t = gloss.render<object>((parts) => ({ parts }));

    expect(t("Read <b>it</b> now", { b: (words) => ({ words }) })).toEqual({
      parts: ["Read ", { words: "it" }, " now"],
    });
    expect(t("<b>it</b>", { b: (words) => ({ words }) })).toEqual({
      words: "it",
    });
  });

  test("an element that is undefined was forgotten", () => {
    const { gloss, say } = createApp();
    const t = gloss.render<undefined>((parts) => parts.join(""));

    expect(t("Read <b>it</b>", { b: () => undefined })).toBe("Read it");
    expect(say()).toEqual(["value-wrong en Read <b>it</b>"]);
  });

  test("what a tag throws is the business of the app", () => {
    const { t } = createApp().gloss;

    expect(() =>
      t("Read <b>it</b>", {
        b: () => {
          throw new Error("mine");
        },
      }),
    ).toThrow("mine");
  });
});

describe("switching", () => {
  test("the words come first, then everything changes at once, and the last one asked for wins", async () => {
    const slow = createGate();
    const storage = createStore();

    const { gloss } = createApp({
      storage,
      languages: {
        de: async () => {
          await slow.wait;

          return {};
        },
        uk: () => Promise.resolve(uk),
      },
    });

    const seen: string[] = [];

    gloss.subscribe(() => {
      seen.push(`${gloss.language.id} ${gloss.language.status.state}`);
    });

    const first = loosen(gloss).set("de");

    expect(gloss.t("Hello {name}", { name: "Ada" })).toBe("Hello Ada");

    const second = gloss.language.set("uk");

    expect(await second).toEqual({ status: "done" });
    slow.open();
    expect(await first).toEqual({ status: "replaced" });
    expect(gloss.t("Hello {name}", { name: "Ada" })).toBe("Привіт Ada");
    expect(storage.read()).toBe("uk");
    expect(seen).toEqual(["en loading", "en loading", "uk ready"]);
  });

  test("a language that is here already changes at once", async () => {
    const { gloss } = createApp({ languages: { uk: () => uk } });
    const listener = vi.fn();

    gloss.subscribe(listener);

    const switched = gloss.language.set("uk");

    expect(gloss.t("Open")).toBe("Відчинено");
    expect(listener).toHaveBeenCalledTimes(1);

    await switched;
  });

  test("going back to what is shown stops what is on its way", async () => {
    const slow = createGate();

    const { gloss } = createApp({
      languages: { uk: () => slow.wait.then(() => uk) },
    });

    const { t } = gloss.words();
    const away = gloss.language.set("uk");

    expect(gloss.language.status).toEqual({ state: "loading", language: "uk" });
    expect(await gloss.language.set("en")).toEqual({ status: "done" });
    expect(gloss.language.status).toEqual({ state: "ready" });

    slow.open();

    expect(await away).toEqual({ status: "replaced" });
    expect(gloss.language.id).toBe("en");
    expect(gloss.words().t).toBe(t);
  });

  test("offline: it says so, nothing changes, and it may be tried again", async () => {
    let isOffline = true;

    const { gloss, say } = createApp({
      languages: {
        uk: () => {
          if (isOffline) {
            return Promise.reject(new Error("offline"));
          }

          return Promise.resolve(uk);
        },
      },
    });

    expect(await gloss.language.set("uk")).toMatchObject({
      status: "failed",
      error: { code: "load-failed", language: "uk" },
    });
    expect(gloss.language).toMatchObject({
      id: "en",
      status: {
        state: "failed",
        language: "uk",
        error: { code: "load-failed" },
      },
    });
    expect(say()).toEqual(["load-failed uk"]);

    isOffline = false;

    expect(await gloss.language.set("uk")).toEqual({ status: "done" });
    expect(gloss.t("Open")).toBe("Відчинено");
    expect(gloss.language.status).toEqual({ state: "ready" });
  });

  test("a file that throws at once, or holds no texts, did not come", async () => {
    const { gloss, say } = createApp({
      languages: {
        uk: () => {
          throw new Error("gone");
        },
        de: () => Promise.resolve("<!doctype html>"),
      },
    });

    expect(await gloss.language.set("uk")).toMatchObject({ status: "failed" });
    expect(await loosen(gloss).set("de")).toMatchObject({
      status: "failed",
    });
    expect(say()).toEqual(["load-failed uk", "load-failed de"]);
  });

  test("the words stay the same until the language is another one", async () => {
    const { gloss } = createApp();
    const before = gloss.words();
    const changes: boolean[] = [];

    gloss.subscribe(() => {
      changes.push(gloss.words() !== before);
    });
    await gloss.language.set("uk");
    await gloss.language.set("uk");

    expect(changes).toEqual([false, true]);
    expect(gloss.words()).toBe(gloss.words());
  });

  test("a language nobody has is refused, and told", async () => {
    const { gloss, say } = createApp();

    expect(await loosen(gloss).set("xx")).toMatchObject({
      status: "failed",
      error: { code: "unknown-language" },
    });
    expect(gloss.language.id).toBe("en");
    expect(say()).toEqual(["unknown-language xx"]);
  });

  test("the file of the source comes along, and without it there is still the code", async () => {
    let isThere = false;

    const { gloss, say } = createApp({
      languages: {
        en: async () => {
          if (!isThere) {
            throw new Error("gone");
          }

          return { Open: "Open now" };
        },
        uk: () => Promise.resolve({}),
      },
    });

    expect(await gloss.language.set("en")).toEqual({ status: "done" });
    expect(await gloss.language.set("uk")).toEqual({ status: "done" });
    expect(gloss.t("Open")).toBe("Open");
    expect(say()).toEqual([
      "load-failed en",
      "load-failed en",
      "text-missing uk Open",
    ]);

    isThere = true;
    await gloss.language.set("en");

    expect(gloss.t("Open")).toBe("Open now");
  });

  test("a page that brings the file of the source changes the words of the app", async () => {
    const { gloss } = createApp({
      languages: { en: () => Promise.resolve({ Open: "Open now" }), uk: {} },
    });

    const listener = vi.fn();

    gloss.subscribe(listener);
    await gloss.in("uk");
    await gloss.in("uk");

    expect(gloss.t("Open")).toBe("Open now");
    expect(listener).toHaveBeenCalledTimes(1);
  });

  test("a listener that switches back at once wins, and its choice is kept", async () => {
    const storage = createStore();
    const { gloss } = createApp({ storage, languages: { uk, "pt-BR": {} } });
    const answers: unknown[] = [];

    const stop = gloss.subscribe(() => {
      stop();
      answers.push(gloss.language.set("en"));
    });

    expect(await gloss.language.set("uk")).toEqual({ status: "replaced" });
    expect(await Promise.all(answers)).toEqual([{ status: "done" }]);
    expect(gloss.language.id).toBe("en");
    expect(storage.read()).toBe("en");
  });

  test("a listener that asks for a language that never comes loses nothing", async () => {
    const storage = createStore();

    const { gloss } = createApp({
      storage,
      languages: {
        uk,
        "pt-BR": () => Promise.reject(new Error("offline")),
      },
    });

    const answers: unknown[] = [];

    const stop = gloss.subscribe(() => {
      stop();
      answers.push(gloss.language.set("pt-BR"));
    });

    expect(await gloss.language.set("uk")).toEqual({ status: "done" });
    await Promise.all(answers);
    expect(gloss.language.id).toBe("uk");
    expect(storage.read()).toBe("uk");
  });

  test("a list with a hundred wrong rows is told once", () => {
    const { gloss, say } = createApp();

    for (const row of Array.from({ length: 100 }, () => Number.NaN)) {
      expect(gloss.format.number(row)).toBe("");
      expect(gloss.format.date(row)).toBe("");
    }

    expect(say()).toEqual(["value-wrong en", "value-wrong en"]);
  });

  test("format may be taken out of a Gloss once, and follows the language", async () => {
    const { gloss } = createApp();
    const { format } = gloss;

    expect(format.number(1.5)).toBe("1.5");
    await gloss.language.set("uk");
    expect(format.number(1.5)).toBe("1,5");
    expect(format.date(new Date(2027, 0, 10))).toBe("10 січ. 2027 р.");
    expect(format.list(["а", "б"])).toBe("а і б");
    expect(format.relative(Date.now())).toBe("зараз");
    expect(gloss.format).toBe(format);
  });

  test("a file that is asked for twice comes once", async () => {
    const load = vi.fn(() => Promise.resolve(uk));
    const { gloss } = createApp({ languages: { uk: load } });

    await Promise.all([
      gloss.in("uk"),
      gloss.in("uk"),
      gloss.language.set("uk"),
    ]);
    await gloss.in("uk");

    expect(load).toHaveBeenCalledTimes(1);
  });

  test("a store that breaks is told, and the language is shown", async () => {
    const fail = () => {
      throw new Error("full");
    };

    const { gloss, say } = createApp({
      storage: { getItem: fail, setItem: fail },
    });

    await gloss.start();

    expect(await gloss.language.set("uk")).toEqual({ status: "done" });
    expect(gloss.language.id).toBe("uk");
    expect(say()).toEqual(["storage-failed", "storage-failed uk"]);
  });

  test("a listener that breaks does not stop the others", async () => {
    const complain = vi.spyOn(console, "error").mockImplementation(() => {});
    const { gloss } = createApp();
    const listener = vi.fn();

    gloss.subscribe(() => {
      throw new Error("mine");
    });
    gloss.subscribe(listener);
    await gloss.language.set("uk");

    expect(listener).toHaveBeenCalledTimes(2);
    expect(complain).toHaveBeenCalledTimes(2);
  });

  test("who stops listening hears nothing, also when two share a function", async () => {
    const { gloss } = createApp();
    const listener = vi.fn();
    const stop = gloss.subscribe(listener);

    gloss.subscribe(listener);
    stop();
    stop();
    await gloss.language.set("uk");

    expect(listener).toHaveBeenCalledTimes(2);
  });

  test("who is stopped by another listener hears nothing more", async () => {
    const { gloss } = createApp({ languages: { uk } });
    const listener = vi.fn();
    const stops: (() => void)[] = [];

    gloss.subscribe(() => {
      stops.forEach((stop) => {
        stop();
      });
    });
    stops.push(gloss.subscribe(listener));
    await gloss.language.set("uk");

    expect(listener).not.toHaveBeenCalled();
  });

  test("what onError gives back may be a promise of another kind", async () => {
    const complain = vi.spyOn(console, "error").mockImplementation(() => {});

    const gloss = new Gloss({
      source: "en",
      adapter: createMockAdapter().adapter,
      languages: { uk },
      onError: () => ({
        then: (_: unknown, fail: (reason: unknown) => void) => {
          fail("offline");
        },
      }),
    });

    (await gloss.in("uk")).t("Nobody translated this");
    await Promise.resolve();
    await Promise.resolve();

    expect(complain.mock.calls).toEqual([
      ["Gloss: a listener failed.", "offline"],
    ]);
  });

  test("who listens again while it is told hears it once", async () => {
    const { gloss } = createApp({ languages: { uk } });
    const heard: string[] = [];

    const listen = () => {
      const stop = gloss.subscribe(() => {
        heard.push(gloss.language.id);
        stop();

        // Without an end the test would never come back.
        if (heard.length < 10) {
          listen();
        }
      });
    };

    listen();
    await gloss.language.set("uk");

    expect(heard).toEqual(["uk"]);
  });

  test("dispose forgets who listens and what is on its way", async () => {
    const slow = createGate();

    const { gloss } = createApp({
      languages: { uk: () => slow.wait.then(() => uk) },
    });

    const listener = vi.fn();
    const away = gloss.language.set("uk");

    gloss.subscribe(listener);
    gloss.dispose();
    slow.open();

    expect(await away).toEqual({ status: "replaced" });
    expect(gloss.language).toMatchObject({
      id: "en",
      status: { state: "ready" },
    });
    expect(listener).not.toHaveBeenCalled();
  });
});

describe("the first language", () => {
  const start = async (more: object) => {
    const { gloss } = createApp(more);

    await gloss.start();

    return gloss.language.id;
  };

  test("what was chosen wins, then the device, then the source", async () => {
    const detect = () => ["fr-FR", "uk-UA"];

    expect(await start({ storage: createStore("pt-BR"), detect })).toBe(
      "pt-BR",
    );
    expect(await start({ storage: createStore("xx"), detect })).toBe("uk");
    expect(await start({ storage: createStore(), detect })).toBe("uk");
    expect(await start({ detect: [() => null, detect] })).toBe("uk");
    expect(await start({ detect: () => ["ja"] })).toBe("en");
    expect(await start({})).toBe("en");
  });

  test("a detector that breaks is told, and the next one is asked", async () => {
    const { gloss, say } = createApp({
      detect: [() => Promise.reject(new Error("no")), () => "uk"],
    });

    expect(await gloss.start()).toEqual({ status: "done" });
    expect(gloss.language.id).toBe("uk");
    expect(say()).toEqual(["storage-failed"]);
  });

  test("what the device says is not kept as a choice", async () => {
    const storage = createStore();

    await start({ storage, detect: () => "uk" });

    expect(storage.read()).toBe(null);
  });

  test("a choice while the store is still asked wins", async () => {
    const slow = createGate();

    const { gloss } = createApp({
      storage: {
        getItem: async () => {
          await slow.wait;

          return "pt-BR";
        },
        setItem: () => {},
      },
    });

    const started = gloss.start();

    await gloss.language.set("uk");
    slow.open();

    expect(await started).toEqual({ status: "replaced" });
    expect(gloss.language.id).toBe("uk");
  });

  test("match always gives one of yours", () => {
    const { match } = createApp().gloss;
    const wanted: Wanted[] = ["uk-UA,uk;q=0.9", ["pt-PT"], "ja", null];

    expect(wanted.map((one) => match(one))).toEqual([
      "uk",
      "pt-BR",
      "en",
      "en",
    ]);
  });
});

describe("the language", () => {
  test("has its own name, and one in the language that is shown", async () => {
    const { gloss } = createApp();

    const say = () =>
      gloss.language.all.map(({ name }) => `${name.own} / ${name.local}`);

    expect(say()).toEqual([
      "English / English",
      "Українська / Ukrainian",
      "Português (Brasil) / Portuguese (Brazil)",
    ]);

    await gloss.language.set("uk");

    expect(say()).toEqual([
      "English / Англійська",
      "Українська / Українська",
      "Português (Brasil) / Португальська (Бразилія)",
    ]);
    expect(gloss.language.name.local).toBe("Українська");
  });

  test("a phone reads the names from the file, and tells once of a name that is not in it", () => {
    vi.stubGlobal("Intl", {
      PluralRules: Intl.PluralRules,
      getCanonicalLocales: Intl.getCanonicalLocales,
    });

    const names = { uk: { en: "Ukrainian", uk: "Українська" } };
    const { gloss, errors } = createApp({ names });
    const [first, second] = gloss.language.all;

    expect(second?.name.local).toBe("Ukrainian");
    expect(errors).toEqual([]);

    // A list of languages is drawn again and again, and one name must not end the app.
    expect(first?.name.own).toBe("en");
    expect(gloss.language.name.own).toBe("en");
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatchObject({ code: "device-lacks", language: "en" });
    expect(errors[0]?.message).toContain("gloss extract");
  });

  test("an app that reads the missing name as it hears of it is not told again", () => {
    vi.stubGlobal("Intl", {
      PluralRules: Intl.PluralRules,
      getCanonicalLocales: Intl.getCanonicalLocales,
    });

    let told = 0;

    const { gloss } = createApp({
      onError: () => {
        told += 1;

        return gloss.language.name.own;
      },
    });

    expect(gloss.language.name.own).toBe("en");
    expect(told).toBe(1);
  });

  test("the direction", async () => {
    const { gloss } = createApp({ languages: { "ar-EG": {} } });

    expect(gloss.language.direction).toBe("ltr");
    expect((await loosen(gloss).in("ar-EG")).language.direction).toBe("rtl");
    expect(createApp({ pseudo: "mirrored" }).gloss.language.direction).toBe(
      "rtl",
    );
  });

  test("a language that is written wrong is told at once", () => {
    expect(() => createApp({ languages: { pt_BR: {} } })).toThrow(
      '"pt_BR" is no language. Write it as "pt-BR"',
    );
  });

  test("a phone without plural rules is told at once", () => {
    vi.stubGlobal("Intl", { ...Intl, PluralRules: undefined });
    expect(() => createApp()).toThrow("hermes-intl");

    vi.stubGlobal("Intl", undefined);
    expect(() => createApp()).toThrow("hermes-intl");
  });
});

describe("languages for testing", () => {
  test("long: in brackets, and values and tags as they are", () => {
    const { t } = createApp({ pseudo: "long" }).gloss;

    expect(t("Hello {name}", { name: "Ada" })).toBe("[Ĥéļļö Ada~~~~]");
    expect(t("See <b>it</b>", { b: (words) => `*${words}*` })).toBe(
      "[Šéé *îţ*~~~]",
    );
    expect(t("{count} new", { count: 5 })).toBe("[5 ñéŵ~~]");
  });

  test("mirrored: a value is not turned around", () => {
    const { t } = createApp({ pseudo: "mirrored" }).gloss;

    expect(t("Hello {name}", { name: "Ada" })).toBe("\u202EHello \u202CAda");
  });
});

describe("a server", () => {
  test("300 requests at once do not mix their languages", async () => {
    const { gloss } = createApp();
    const requests = Array.from({ length: 300 }, (_, index) => index);

    const said = await Promise.all(
      requests.map(async (index) => {
        const page = await gloss.in(gloss.match(index % 2 === 0 ? "uk" : "ja"));

        await wait(index % 5);

        return `${page.language.id} ${page.t("Open")}`;
      }),
    );

    expect(new Set(said)).toEqual(new Set(["uk Відчинено", "en Open"]));
    expect(said.filter((one) => one === "en Open")).toHaveLength(150);
    expect(gloss.language.id).toBe("en");
  });

  test("a page is a source that never changes", async () => {
    const page = await createApp().gloss.in("uk");
    const stop = page.subscribe(() => {});
    const t = page.render<string>((parts) => parts.join("|"));

    stop();

    expect(page.words()).toBe(page.words());
    expect(page.words().t).toBe(page.t);
    expect(
      t("Read <link>terms of {name}</link>", {
        name: "Ada",
        link: (words) => words,
      }),
    ).toBe("Умови Ada тут");
    expect(await page.language.set("en")).toMatchObject({
      status: "failed",
      error: { code: "one-language" },
    });
  });

  test("a file that does not come is an error there", async () => {
    const { gloss, say } = createApp({
      languages: { uk: () => Promise.reject(new Error("gone")) },
    });

    await expect(gloss.in("uk")).rejects.toThrow(
      'the file of "uk" did not come',
    );
    await expect(loosen(gloss).in("xx")).rejects.toThrow(
      '"xx" is none of your languages. There are en, uk.',
    );
    expect(say()).toEqual([]);
  });

  test("dates follow the time zone of the page", async () => {
    const now = () => Date.UTC(2027, 0, 10, 12);
    const { gloss } = createApp({ now });
    const { format } = await gloss.in("en", { timeZone: "Pacific/Kiritimati" });

    expect(format.date(now())).toBe("Jan 11, 2027");
    expect(gloss.format.relative(now())).toBe("now");
  });

  test.each(["Kyiv", "", "Europe/Nowhere"])(
    "a time zone called %j is told, and the page is shown",
    async (timeZone) => {
      const { gloss, say, errors } = createApp();
      const { t, format } = await gloss.in("uk", { timeZone });

      expect(t("Open")).toBe("Відчинено");
      expect(format.date(new Date(2027, 0, 10))).toBe("10 січ. 2027 р.");
      expect(say()).toEqual(["value-wrong uk"]);
      expect(errors[0]?.message).not.toContain("Kyiv");
    },
  );

  test("the clock is the one of the device, unless you bring your own", () => {
    expect(createApp().gloss.format.relative(Date.now())).toBe("now");
  });

  test("every: one page for each language", async () => {
    const pages = await every(createApp().gloss);

    expect(
      pages.map(({ language, t }) => `${language.id} ${t("Open")}`),
    ).toEqual(["en Open", "uk Відчинено", "pt-BR Open"]);
  });
});

test("a mock says what it was asked, and breaks on demand", async () => {
  const mock = createMockAdapter();
  const { gloss, say } = createApp({ adapter: mock.adapter });
  const { t } = await gloss.in("uk");

  mock.break("Hello {name}");

  expect(t("Hello {name}", { name: "Ada" })).toBe("Hello Ada");
  expect(say()).toEqual(["text-broken uk Hello {name}"]);
  expect(mock.asked[0]).toEqual({ id: "Hello {name}", language: "uk" });
});

test("a static file of the source that holds no texts is told", async () => {
  const { gloss, say } = createApp({
    languages: { en: { default: [] } },
  });

  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();

  expect(gloss.t("Open")).toBe("Open");
  expect(say()).toEqual(["load-failed en"]);
});
