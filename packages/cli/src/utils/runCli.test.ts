import path from "node:path";
import { lingui } from "@priemskiyyy/gloss-lingui";
import { createProject } from "src/utils/createProject.fixture";
import { runCli } from "src/utils/runCli";
import { describe, expect, test } from "vitest";

const run = async (
  load: (file: string) => Promise<unknown>,
  ...given: string[]
) => {
  const out: string[] = [];
  const err: string[] = [];

  const code = await runCli(given, {
    folder: "/app",
    out: (text) => {
      out.push(text);
    },
    err: (text) => {
      err.push(text);
    },
    load,
  });

  return { code, out: out.join("\n"), err: err.join("\n") };
};

const nothing = async () => ({});

describe("whoever does not know it", () => {
  test.each([[[]], [["help"]], [["--help"]], [["check", "-h"]]])(
    "reads how it goes: %j",
    async (given) => {
      const { code, out } = await run(nothing, ...given);

      expect(code).toBe(0);
      expect(out).toMatch(/^Usage: gloss <command>/);
    },
  );

  test.each([
    [["nothing"], 'There is no command "nothing".'],
    [
      ["extract", "uk"],
      '"extract" is about all languages, so it takes no "uk".',
    ],
    [["add"], 'Which language? Write it as in "gloss add uk".'],
    [["approve"], 'Which language? Write it as in "gloss approve uk".'],
    [["check", "--prune"], '"--prune" is only for "gloss extract".'],
    [["check", "--jsn"], "Unknown option '--jsn'"],
  ])("hears what is wrong with %j", async (given, said) => {
    const { code, err } = await run(nothing, ...given);

    expect(code).toBe(2);
    expect(err).toContain(said);
    expect(err).toContain("Usage: gloss <command>");
  });
});

describe("the config", () => {
  const good = {
    code: "src",
    catalogs: "languages",
    source: "en",
    adapter: () => lingui(),
  };

  test("is looked for where the command runs, or where --config says", async () => {
    const asked: string[] = [];

    const load = async (file: string) => {
      asked.push(file);

      return {};
    };

    await run(load, "check");
    await run(load, "check", "--config", "web/gloss.config.ts");

    expect(asked).toEqual([
      path.resolve("/app/gloss.config.ts"),
      path.resolve("/app/web/gloss.config.ts"),
    ]);
  });

  test("that cannot be loaded is told with the whole error", async () => {
    const { code, err } = await run(async () => {
      throw new Error("Cannot find module 'x'");
    }, "check");

    expect(code).toBe(2);
    expect(err).toContain("gloss.config.ts could not be loaded.");
    expect(err).toContain("Cannot find module 'x'");
    expect(err).toContain("runCli.test.ts");
  });

  test.each([
    [undefined, "exports no config by default"],
    [{ default: "src" }, "exports no config by default"],
    [
      { default: { catalogs: "languages", adapter: "lingui" } },
      '"code" is a folder, such as "src", and "source" is a language, such as "en", and "adapter" is a function that makes your adapter.',
    ],
    [{ default: { ...good, source: "ua" } }, 'Do you mean "uk"?'],
    [{ default: good }, "no such file or directory"],
  ])("that is none: %j", async (loaded, said) => {
    const { code, err } = await run(async () => loaded, "extract");

    expect(code).toBe(2);
    expect(err).toContain(said);
  });

  test("something that is thrown and no error is shown as it is", async () => {
    const { code, err } = await run(
      async () => ({
        default: {
          ...good,
          adapter: () => {
            throw { reason: "tired" };
          },
        },
      }),
      "check",
    );

    expect(code).toBe(2);
    expect(err).toContain("{ reason: 'tired' }");
  });
});

describe("a language that somebody typed", () => {
  test.each([
    ["ua", 'Nobody speaks "ua". That is a country. Do you mean "uk"?'],
    ["cz", 'Nobody speaks "cz". That is a country. Do you mean "cs"?'],
    ["xx", 'Nobody speaks "xx".'],
    ["xyz", 'Nobody speaks "xyz".'],
    ["ukrainian", '"ukrainian" is no language. Write it like "uk" or "pt-BR".'],
    ["en_US", '"en_US" is no language. Write it like "uk" or "pt-BR".'],
  ])("%s is none", async (written, said) => {
    const { run: runIn, code } = createProject();

    code("a.ts", 't("One")');

    expect(await runIn("add", written)).toEqual({ code: 2, lines: [said] });
  });

  test("is written as everybody writes it", async () => {
    const { run: runIn, code, get } = createProject();

    code("a.ts", 't("One")');
    await runIn("add", "pt-br");

    expect(get("pt-BR")).toEqual({ One: "" });
  });
});
