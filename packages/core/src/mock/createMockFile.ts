import type { Catalog } from "src/types/Catalog";
import type { MockFile } from "src/types/mock/MockFile";

type Waiting = {
  bring: (catalog: Catalog) => void;
  refuse: (error: unknown) => void;
};

/** Whoever waited goes on. It takes no timer, as a test may have stopped the clock. */
const letOthersWork = async () => {
  for (let turn = 0; turn < 20; turn += 1) {
    await Promise.resolve();
  }
};

/**
 * The file of a language that comes when your test says so, or never. For the screens that nobody sees on a quick machine: the spinner, and what stands there when somebody is offline.
 *
 * @example
 * const uk = createMockFile({ "Your cart": "Ваш кошик" });
 * const gloss = new Gloss({ source: "en", adapter: lingui(), languages: { uk: uk.load } });
 * const switched = gloss.language.set("uk");
 *
 * expect(gloss.language.status.state).toBe("loading");
 * await uk.arrive();
 * expect(gloss.t("Your cart")).toBe("Ваш кошик");
 */
export const createMockFile = (catalog: Catalog): MockFile => {
  let waiting: Waiting[] = [];
  let asked = 0;

  const answer = async (how: (one: Waiting) => void) => {
    const now = waiting;

    if (now.length === 0) {
      throw new Error("Nobody waits for this file.");
    }

    waiting = [];
    now.forEach(how);
    await letOthersWork();
  };

  return {
    load: () => {
      asked += 1;

      return new Promise((bring, refuse) => {
        waiting.push({ bring, refuse });
      });
    },
    arrive: () =>
      answer(({ bring }) => {
        bring(catalog);
      }),
    fail: (error = new Error("Nobody is online.")) =>
      answer(({ refuse }) => {
        refuse(error);
      }),
    get asked() {
      return asked;
    },
  };
};
