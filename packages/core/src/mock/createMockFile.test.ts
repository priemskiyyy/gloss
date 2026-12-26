import { createMockAdapter } from "src/mock/createMockAdapter";
import { createMockFile } from "src/mock/createMockFile";
import { Gloss } from "src/utils/Gloss";
import { expect, test } from "vitest";

const open = () => {
  const uk = createMockFile({ Hello: "Привіт" });

  const gloss = new Gloss({
    source: "en",
    adapter: createMockAdapter().adapter,
    languages: { uk: uk.load },
  });

  return { uk, gloss };
};

test("the words come when the test says so", async () => {
  const { uk, gloss } = open();
  const switched = gloss.language.set("uk");

  expect(gloss.language.status).toEqual({ state: "loading", language: "uk" });
  expect(gloss.t("Hello")).toBe("Hello");

  await uk.arrive();

  expect(gloss.t("Hello")).toBe("Привіт");
  expect(await switched).toEqual({ status: "done" });
});

test("a file may fail, and be asked for again", async () => {
  const { uk, gloss } = open();

  const first = gloss.language.set("uk");

  await uk.fail();

  expect(await first).toMatchObject({ status: "failed" });
  expect(gloss.language.status).toMatchObject({
    state: "failed",
    error: { cause: new Error("Nobody is online.") },
  });

  const second = gloss.language.set("uk");

  await uk.arrive();

  expect(await second).toEqual({ status: "done" });

  expect(gloss.language.id).toBe("uk");
  expect(uk.asked).toBe(2);
});

test("a test that answers nobody hears of it", async () => {
  const { uk } = open();

  await expect(uk.arrive()).rejects.toThrow("Nobody waits for this file.");
});
