import { inspect } from "node:util";
import { differs, oracleProperty, pass } from "@tanstack/oracles";
import type { Calibration, Observation, Verdict } from "@tanstack/oracles";
import { Gloss } from "src/index";
import type { Catalog, KeyValueStoreLike, Switched } from "src/index";
import { mislabel } from "src/laws/mislabel.fixture";
import { histories } from "src/laws/switchHistory.fixture";
import type { History, Step, Tongue } from "src/laws/switchHistory.fixture";
import { createMockAdapter } from "src/mock";
import { match } from "ts-pattern";

const TONGUES: Tongue[] = ["en", "uk", "de", "pl"];
const HELLO = "Hello";
const REST = "Not translated";

const catalogs = {
  en: { [HELLO]: "Hello!", [REST]: "Not translated!" },
  uk: { [HELLO]: "Привіт" },
  de: { [HELLO]: "Hallo" },
  pl: { [HELLO]: "Cześć" },
} satisfies { [Name in Tongue]: { [text: string]: string } };

/** After every history everything that is still on its way comes, so that nothing may hang. */
const ENDING: Step[] = [
  { act: "the store answers" },
  { act: "arrive", language: "uk", brings: "words" },
  { act: "arrive", language: "de", brings: "words" },
  { act: "arrive", language: "en", brings: "words" },
  { act: "the store answers" },
  { act: "the store answers" },
  { act: "the store answers" },
];

// The model keeps the few things that a person could write on paper, and knows nothing about Gloss.

type Screen = { language: Tongue; status: string; words: string[] };

const OVERTAKEN = "a file came after somebody had chosen another language";
const AGAIN = "a file failed, and came when it was asked for again";
const SPARE = "the file of the source came last";
const HURRY = "somebody chose while the store was still read";
const QUEUED = "a choice waited behind another one in a slow store";
const SHARED = "a page and the app waited for one file";
const HELD = "a language failed, and the old one stayed";

const STATES = [OVERTAKEN, AGAIN, SPARE, HURRY, QUEUED, SHARED, HELD];

type Ask = {
  kind: "choose" | "start" | "page";
  language: Tongue;
  waits: Set<Tongue>;
  isBroken: boolean;
  outcome: string;
};

const createModel = ({ hasSourceFile, store, kept, device }: History) => {
  const here = new Set<Tongue>(hasSourceFile ? ["pl"] : ["pl", "en"]);
  const coming = new Set<Tongue>();
  const failed = new Set<Tongue>();
  const asks: Ask[] = [];
  const told: string[] = [];
  const entered = new Set<string>();
  let reads: { ask: Ask; value: string | null }[] = [];
  let latest: Ask | null = null;
  let shown: Tongue = "en";
  let status = "ready";
  let value = kept;
  let writing: Tongue | null = null;
  let next: Tongue | null = null;

  const isSourceHere = () => hasSourceFile && here.has("en");

  const say = (language: Tongue) => {
    const spare = isSourceHere() ? "!" : "";
    const rest = `${REST}${spare}`;

    if (language === "en") {
      return [`${HELLO}${spare}`, rest];
    }

    return [catalogs[language][HELLO], rest];
  };

  const keep = (language: Tongue) => {
    match(store)
      .with("broken", () => {
        told.push(`storage-failed ${language}`);
      })
      .with("quick", () => {
        value = language;
      })
      .with("slow", () => {
        if (writing === null) {
          writing = language;
        } else {
          entered.add(QUEUED);
          next = language;
        }
      })
      .exhaustive();
  };

  const settle = (ask: Ask) => {
    const { kind, language, isBroken } = ask;

    if (kind === "page") {
      ask.outcome = isBroken ? "failed" : say(language).join(", ");
    } else if (ask !== latest) {
      entered.add(OVERTAKEN);
      ask.outcome = "replaced";
    } else if (isBroken && language !== "en") {
      entered.add(HELD);
      ask.outcome = "failed";
      status = `failed ${language}`;
    } else {
      ask.outcome = "done";
      shown = language;
      status = "ready";

      if (kind === "choose") {
        keep(language);
      }
    }
  };

  const go = (ask: Ask, language: Tongue) => {
    ask.language = language;

    for (const file of new Set<Tongue>([language, "en"])) {
      if (!here.has(file)) {
        ask.waits.add(file);
        coming.add(file);
      }
    }

    if (ask.waits.size === 0) {
      settle(ask);
    } else if (ask.kind !== "page") {
      status = `loading ${language}`;
    }
  };

  const createAsk = (kind: Ask["kind"]) => {
    const ask: Ask = {
      kind,
      language: "en",
      waits: new Set(),
      isBroken: false,
      outcome: "nobody knows",
    };

    asks.push(ask);

    return ask;
  };

  const find = (wanted: string | null): Tongue | null => {
    const [language] = wanted?.split("-") ?? [];

    return TONGUES.find((id) => id === language) ?? null;
  };

  const goOn = (ask: Ask, read: string | null) => {
    if (ask !== latest) {
      entered.add(HURRY);
      ask.outcome = "replaced";

      return;
    }

    go(ask, find(read) ?? find(device) ?? "en");
  };

  const arrive = (file: Tongue, { isWords }: { isWords: boolean }) => {
    if (!coming.has(file)) {
      return;
    }

    const waiting = asks.filter(({ waits }) => waits.has(file));

    coming.delete(file);

    if (isWords) {
      here.add(file);
    } else {
      failed.add(file);
    }

    if (isWords && failed.has(file)) {
      entered.add(AGAIN);
    }

    if (
      waiting.some(({ kind }) => kind === "page") &&
      waiting.some(({ kind }) => kind !== "page")
    ) {
      entered.add(SHARED);
    }

    // `gloss.in` throws when the file of its own language fails, so `onError` hears only of the other files.
    if (
      !isWords &&
      waiting.some(({ kind, language }) => kind !== "page" || language !== file)
    ) {
      told.push(`load-failed ${file}`);
    }

    for (const ask of waiting) {
      ask.waits.delete(file);

      if (!isWords && ask.language === file) {
        ask.isBroken = true;
      }

      if (ask.waits.size === 0) {
        if (file === "en" && ask.language !== "en") {
          entered.add(SPARE);
        }

        settle(ask);
      }
    }
  };

  const answer = () => {
    const now = reads;

    reads = [];

    if (writing !== null) {
      value = writing;
      writing = next;
      next = null;
    }

    for (const { ask, value: read } of now) {
      goOn(ask, read);
    }
  };

  const take = (step: Step) => {
    match(step)
      .with({ act: "choose" }, ({ language }) => {
        const ask = createAsk("choose");

        latest = ask;
        go(ask, language);
      })
      .with({ act: "page" }, ({ language }) => {
        go(createAsk("page"), language);
      })
      .with({ act: "arrive" }, ({ language, brings }) => {
        arrive(language, { isWords: brings === "words" });
      })
      .with({ act: "the store answers" }, answer)
      .with({ act: "start" }, () => {
        const ask = createAsk("start");

        latest = ask;

        match(store)
          .with("slow", () => {
            reads.push({ ask, value });
          })
          .with("broken", () => {
            told.push("storage-failed null");
            goOn(ask, null);
          })
          .with("quick", () => {
            goOn(ask, value);
          })
          .exhaustive();
      })
      .exhaustive();
  };

  return {
    take,
    entered,
    getScreen: (): Screen => ({ language: shown, status, words: say(shown) }),
    getEnd: () => ({
      outcomes: asks.map(({ outcome }) => outcome),
      kept: value,
      told: [...told].sort(),
    }),
  };
};

const model = (history: History) => {
  const paper = createModel(history);

  const screens = [...history.steps, ...ENDING].map((step) => {
    paper.take(step);

    return paper.getScreen();
  });

  return { screens, ...paper.getEnd() };
};

const reached = (history: History) => {
  const paper = createModel(history);

  for (const step of [...history.steps, ...ENDING]) {
    paper.take(step);
  }

  return [...paper.entered];
};

const pause = async () =>
  new Promise<void>((resolve) => {
    setImmediate(resolve);
  });

const createFiles = () => {
  const open = new Map<Tongue, (file: Promise<Catalog>) => void>();

  return {
    ask: async (language: Tongue) =>
      new Promise<Catalog>((resolve) => {
        open.set(language, resolve);
      }),
    arrive: (
      language: Tongue,
      brings: Extract<Step, { act: "arrive" }>["brings"],
    ) => {
      const come = open.get(language);

      if (come === undefined) {
        return;
      }

      open.delete(language);

      const file = match(brings)
        .with("words", async () => mislabel({ default: catalogs[language] }))
        .with("nothing", async () => Promise.reject(new Error("offline")))
        .with("a page", async () => mislabel("<!doctype html><p>Not found</p>"))
        .exhaustive();

      come(file);
    },
  };
};

const createSlowStore = ({ store, kept }: History) => {
  let value = kept;
  let open: (() => void)[] = [];

  const wait = async () => {
    if (store === "broken") {
      throw new Error("The store is full");
    }

    if (store === "slow") {
      await new Promise<void>((resolve) => {
        open.push(resolve);
      });
    }
  };

  return {
    store: {
      getItem: async () => {
        const read = value;

        await wait();

        return read;
      },
      setItem: async (_, next) => {
        await wait();
        value = next;
      },
    } satisfies KeyValueStoreLike,
    answer: () => {
      const now = open;

      open = [];

      for (const resolve of now) {
        resolve();
      }
    },
    read: () => value,
  };
};

type Observe = (checkpoint: string, value: unknown) => void;

type Spoiled = {
  /** Whether choices reach Gloss the other way round. */
  isReversed?: boolean;
  /** Whether what the device says is kept like a choice. */
  isKeeping?: boolean;
  /** Whether nobody listens. */
  isDeaf?: boolean;
};

/** Two choices in a row, the other way round. */
const reverse = (steps: Step[]) =>
  steps.map((step, at) => {
    const [before, after] = [steps[at - 1], steps[at + 1]];

    if (step.act !== "choose") {
      return step;
    }

    if (before?.act === "choose") {
      return before;
    }

    if (after?.act === "choose") {
      return after;
    }

    return step;
  });

const drive =
  ({ isReversed, isKeeping, isDeaf }: Spoiled = {}) =>
  async (history: History, observe: Observe) => {
    const { hasSourceFile, device, steps } = history;
    const files = createFiles();
    const { store, answer, read } = createSlowStore(history);
    const told: string[] = [];
    const outcomes: string[] = [];

    const gloss = new Gloss({
      source: "en",
      adapter: createMockAdapter().adapter,
      languages: {
        uk: async () => files.ask("uk"),
        de: async () => files.ask("de"),
        pl: catalogs.pl,
        ...(hasSourceFile ? { en: async () => files.ask("en") } : {}),
      },
      storage: store,
      detect: () => device,
      onError: ({ code, language }) => {
        if (code !== "text-missing") {
          told.push(`${code} ${language}`);
        }
      },
    });

    const look = ({ t }: { t: typeof gloss.t }) => {
      const { id, status } = gloss.language;

      return {
        language: id,
        status:
          status.state === "ready"
            ? "ready"
            : `${status.state} ${status.language}`,
        words: [t(HELLO), t(REST)],
      };
    };

    let heard = look(gloss.words());

    if (isDeaf !== true) {
      gloss.subscribe(() => {
        heard = look(gloss.words());
      });
    }

    const note = (ending: Promise<string>) => {
      const at = outcomes.push("nobody knows") - 1;

      ending.then(
        (outcome) => {
          outcomes[at] = outcome;
        },
        (error: unknown) => {
          outcomes[at] = inspect(error);
        },
      );
    };

    const getStatus = async (switching: Promise<Switched>) =>
      (await switching).status;

    const openPage = async (language: Tongue) => {
      try {
        const { t } = await gloss.in(language);

        return [t(HELLO), t(REST)].join(", ");
      } catch {
        return "failed";
      }
    };

    const start = async () => {
      const status = await getStatus(gloss.start());

      if (isKeeping === true) {
        await store.setItem("gloss.language", gloss.language.id);
      }

      return status;
    };

    const take = (step: Step) => {
      match(step)
        .with({ act: "choose" }, ({ language }) => {
          note(getStatus(gloss.language.set(language)));
        })
        .with({ act: "page" }, ({ language }) => {
          note(openPage(language));
        })
        .with({ act: "arrive" }, ({ language, brings }) => {
          files.arrive(language, brings);
        })
        .with({ act: "the store answers" }, answer)
        .with({ act: "start" }, () => {
          note(start());
        })
        .exhaustive();
    };

    const all = isReversed === true ? reverse(steps) : steps;

    for (const step of [...all, ...ENDING]) {
      take(step);
      await pause();

      observe("screen", look(gloss.words()));
      // The one `t` that never changes says the same as the words of this moment.
      observe("screen", look(gloss));
      observe("heard", heard);
    }

    observe("outcomes", outcomes);
    observe("kept", read());
    observe("told", [...told].sort());
  };

const LAWS = {
  screen:
    "the words come first, then everything at once, and the last one that was asked for wins",
  heard: "whoever listens sees what is shown",
  outcomes: "every asking ends, and says how",
  kept: "only a choice is kept, and never an older one",
  told: "a problem is told once",
};

const check = (
  trace: Observation[],
  expected: ReturnType<typeof model>,
): Verdict => {
  const seen = trace.map(({ value }) => value);

  const verdicts = [
    ...expected.screens.flatMap((screen, at) => [
      differs("screen", LAWS.screen, seen[at * 3], screen),
      differs("screen", LAWS.screen, seen[at * 3 + 1], screen),
      differs("heard", LAWS.heard, seen[at * 3 + 2], screen),
    ]),
    differs("outcomes", LAWS.outcomes, seen.at(-3), expected.outcomes),
    differs("kept", LAWS.kept, seen.at(-2), expected.kept),
    differs("told", LAWS.told, seen.at(-1), expected.told),
  ];

  return verdicts.find((verdict) => verdict !== undefined) ?? pass;
};

const plain: Omit<History, "steps"> = {
  hasSourceFile: false,
  store: "quick",
  kept: null,
  device: null,
};

const constructed: { name: string; enters: string[]; build: () => History }[] =
  [
    {
      name: "the first file comes last",
      enters: [OVERTAKEN],
      build: () => ({
        ...plain,
        steps: [
          { act: "choose", language: "uk" },
          { act: "choose", language: "de" },
          { act: "arrive", language: "de", brings: "words" },
          { act: "arrive", language: "uk", brings: "words" },
        ],
      }),
    },
    {
      name: "a file fails, and is asked for again",
      enters: [HELD, AGAIN],
      build: () => ({
        ...plain,
        steps: [
          { act: "choose", language: "uk" },
          { act: "arrive", language: "uk", brings: "a page" },
          { act: "choose", language: "uk" },
          { act: "arrive", language: "uk", brings: "words" },
        ],
      }),
    },
    {
      name: "the source has a file too, and it is slow",
      enters: [SPARE],
      build: () => ({
        ...plain,
        hasSourceFile: true,
        steps: [
          { act: "choose", language: "uk" },
          { act: "arrive", language: "uk", brings: "words" },
          { act: "arrive", language: "en", brings: "words" },
        ],
      }),
    },
    {
      name: "somebody is quicker than the store",
      enters: [HURRY],
      build: () => ({
        ...plain,
        store: "slow",
        kept: "de",
        steps: [
          { act: "start" },
          { act: "choose", language: "pl" },
          { act: "the store answers" },
        ],
      }),
    },
    {
      name: "three choices and a slow store",
      enters: [QUEUED],
      build: () => ({
        ...plain,
        store: "slow",
        steps: [
          { act: "choose", language: "pl" },
          { act: "choose", language: "en" },
          { act: "choose", language: "pl" },
        ],
      }),
    },
    {
      name: "a page and the app want the same file",
      enters: [SHARED],
      build: () => ({
        ...plain,
        steps: [
          { act: "page", language: "uk" },
          { act: "choose", language: "uk" },
          { act: "arrive", language: "uk", brings: "words" },
        ],
      }),
    },
    {
      name: "the device speaks Ukrainian",
      enters: [],
      build: () => ({
        ...plain,
        device: "uk-UA",
        steps: [
          { act: "start" },
          { act: "arrive", language: "uk", brings: "words" },
        ],
      }),
    },
  ];

const calibrations: Calibration<History, History>[] = [
  {
    name: "the quicker file wins",
    law: LAWS.screen,
    history: { constructed: "the first file comes last" },
    driver: drive({ isReversed: true }),
  },
  {
    name: "nobody is told of a switch",
    law: LAWS.heard,
    history: { constructed: "the first file comes last" },
    driver: drive({ isDeaf: true }),
  },
  {
    name: "what the device says is kept",
    law: LAWS.kept,
    history: { constructed: "the device speaks Ukrainian" },
    driver: drive({ isKeeping: true }),
  },
  {
    name: "an asking that never ends",
    law: LAWS.outcomes,
    history: { constructed: "somebody is quicker than the store" },
    corrupt: (trace) =>
      trace.map(({ checkpoint, value }) => ({
        checkpoint,
        value: checkpoint === "outcomes" ? ["nobody knows", "done"] : value,
      })),
  },
  {
    name: "one problem is told twice",
    law: LAWS.told,
    history: { constructed: "a file fails, and is asked for again" },
    corrupt: (trace) =>
      trace.map(({ checkpoint, value }) => ({
        checkpoint,
        value:
          checkpoint === "told" ? ["load-failed uk", "load-failed uk"] : value,
      })),
  },
];

oracleProperty({
  id: "gloss.switching",
  law: {
    statement:
      "Whichever file is slow, fails or holds something else, and whatever the store does: the words come first and then everything changes at once, the last language that was asked for is shown, whoever listens sees it, every asking ends and says how, only a choice is kept, and a problem is told once.",
    authority:
      "README.md (What it takes care of) and docs/getting-started.md (Make a Gloss).",
    limits:
      "One step after the other, with time for everything that is ready between them. React is not part of it: its own tests and the browser have that.",
  },
  owns: [
    "src/utils/Gloss.ts",
    "src/utils/internal/createCatalogs.ts",
    "src/utils/internal/createKeeper.ts",
    "src/utils/internal/createTeller.ts",
  ],
  histories: {
    arbitrary: histories,
    runs: 1_000,
    fixedSeeds: [20261224],
    states: [...STATES],
    constructed,
  },
  model,
  reached,
  driver: drive(),
  check: (_history, trace, expected) => check([...trace], expected),
  calibrations,
});
