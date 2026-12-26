import { createMockAdapter } from "src/mock/createMockAdapter";
import { fetched } from "src/utils/fetched";
import { Gloss } from "src/utils/Gloss";
import type { GlossError } from "src/utils/GlossError";
import { afterEach, expect, test, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
});

const FILE = "https://example.com/uk.json";

/** A network that gives these answers, one after the other. */
const createNetwork = (...answers: Response[]) => {
  const asked: string[] = [];

  vi.stubGlobal("fetch", (address: string | URL) => {
    asked.push(String(address));

    const answer = answers.shift();

    if (answer === undefined) {
      return Promise.reject(new TypeError("Failed to fetch"));
    }

    return Promise.resolve(answer);
  });

  return asked;
};

const createApp = (file: string | URL) => {
  const errors: GlossError[] = [];

  const gloss = new Gloss({
    source: "en",
    adapter: createMockAdapter().adapter,
    languages: { uk: fetched(file) },
    onError: (error) => {
      errors.push(error);
    },
  });

  return { gloss, errors };
};

test("a file is asked for when somebody chooses its language, and once", async () => {
  const asked = createNetwork(Response.json({ Save: "Зберегти" }));
  const { gloss } = createApp(new URL(FILE));

  expect(asked).toEqual([]);

  await gloss.language.set("uk");
  await gloss.language.set("en");
  await gloss.language.set("uk");

  expect(gloss.t("Save")).toBe("Зберегти");
  expect(asked).toEqual([FILE]);
});

test("what a broken server says is no translation, and the next choice asks again", async () => {
  const asked = createNetwork(
    Response.json({ message: "Out of memory" }, { status: 500 }),
    Response.json({ Save: "Зберегти" }),
  );

  const { gloss, errors } = createApp(FILE);

  expect((await gloss.language.set("uk")).status).toBe("failed");
  expect(gloss.language.id).toBe("en");
  expect(errors).toMatchObject([
    { code: "load-failed", cause: { message: `${FILE} answered with 500.` } },
  ]);

  expect((await gloss.language.set("uk")).status).toBe("done");
  expect(gloss.t("Save")).toBe("Зберегти");
  expect(asked).toEqual([FILE, FILE]);
});

test("a page that says it is not found, and calls it a success, is no translation either", async () => {
  createNetwork(new Response("<!doctype html><title>Shop</title>"));

  const { gloss } = createApp(FILE);

  expect((await gloss.language.set("uk")).status).toBe("failed");
});
