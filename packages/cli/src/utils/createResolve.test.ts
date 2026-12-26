import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createResolve } from "src/utils/createResolve";
import { afterAll, beforeAll, expect, test } from "vitest";

let folder = "";

beforeAll(() => {
  folder = mkdtempSync(path.join(tmpdir(), "gloss-resolve-"));
  mkdirSync(path.join(folder, "src/calls"), { recursive: true });

  for (const file of ["prints.ts", "calls/index.ts", "plain.js"]) {
    writeFileSync(path.join(folder, "src", file), "");
  }
});

afterAll(() => {
  rmSync(folder, { recursive: true });
});

const find = (specifier: string, parentURL: string | undefined) => {
  const context = { conditions: [], importAttributes: {}, parentURL };

  // As Node does it: it knows one package and the files that are there under exactly this name, and throws for the rest.
  const { url } = createResolve(folder)(specifier, context, (wanted) => {
    if (wanted === "zod") {
      return { url: wanted };
    }

    if (wanted.startsWith(".") && parentURL?.startsWith("file:") === true) {
      const found = new URL(wanted, parentURL);

      if (statSync(found, { throwIfNoEntry: false })?.isFile() === true) {
        return { url: found.href };
      }
    }

    throw new Error(`Cannot find module '${wanted}'`);
  });

  return url.replace(pathToFileURL(folder).href, "");
};

test.each([
  ["./prints", "/src/prints.ts"],
  ["./prints.ts", "/src/prints.ts"],
  ["./prints.js", "/src/prints.ts"],
  ["./plain.js", "/src/plain.js"],
  ["./calls", "/src/calls/index.ts"],
  ["../src/calls", "/src/calls/index.ts"],
  ["zod", "zod"],
  ["src/prints", "/src/prints.ts"],
  ["src/calls", "/src/calls/index.ts"],
])("%s is %s", (specifier, expected) => {
  const parent = pathToFileURL(path.join(folder, "src/stress.ts")).href;

  expect(find(specifier, parent)).toBe(expected);
});

test("what is nowhere is told by Node", () => {
  for (const [specifier, parent] of [
    ["@/prints", undefined],
    ["./nowhere", pathToFileURL(path.join(folder, "src/stress.ts")).href],
    ["./prints", "data:text/javascript,"],
  ]) {
    expect(() => find(`${specifier}`, parent)).toThrow(
      `Cannot find module '${specifier}'`,
    );
  }
});
