import { createMockAdapter } from "src/mock/createMockAdapter";
import { cookie } from "src/utils/cookie";
import { Gloss } from "src/utils/Gloss";
import type { GlossError } from "src/utils/GlossError";
import { afterEach, expect, test, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
});

/** A page as a browser has it: what is written goes in one at a time, and what is read are all of them without their rules. */
const openPage = (...cookies: string[]) => {
  const written: string[] = [];

  vi.stubGlobal("document", {
    get cookie() {
      return [
        ...cookies,
        ...written.map((one) => one.slice(0, one.indexOf(";"))),
      ].join("; ");
    },
    set cookie(value: string) {
      written.push(value);
    },
  });

  return written;
};

const createApp = () => {
  const errors: GlossError[] = [];

  const gloss = new Gloss({
    source: "en",
    adapter: createMockAdapter().adapter,
    languages: { uk: {} },
    storage: cookie(),
    onError: (error) => {
      errors.push(error);
    },
  });

  return { gloss, errors };
};

test("a choice is there after a reload, for a year and on every page", async () => {
  const written = openPage("theme=dark");

  await createApp().gloss.language.set("uk");

  expect(written).toEqual([
    "gloss.language=uk; path=/; max-age=31536000; samesite=lax",
  ]);

  const { gloss } = createApp();

  await gloss.start();
  expect(gloss.language.id).toBe("uk");
});

test("a cookie with a longer name is another one", () => {
  openPage("old.gloss.language=uk", "gloss.language.old=uk");

  expect(cookie().getItem("gloss.language")).toBe(undefined);
});

test("a server starts without a word, and a choice that nobody keeps is told", async () => {
  const { gloss, errors } = createApp();

  await gloss.start();
  expect(errors).toEqual([]);

  await gloss.language.set("uk");
  expect(errors.map(({ code }) => code)).toEqual(["storage-failed"]);
});
