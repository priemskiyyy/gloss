import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { lingui } from "@priemskiyyy/gloss-lingui";
import type { Config } from "src/types/Config";
import { config } from "src/utils/config";
import { isRecord } from "src/utils/internal/isRecord";
import { runCli } from "src/utils/runCli";
import { onTestFinished } from "vitest";

/** An app in a folder of its own, and the command in it. */
export const createProject = (changes: Partial<Config> = {}) => {
  const folder = mkdtempSync(path.join(tmpdir(), "gloss-"));

  onTestFinished(() => {
    rmSync(folder, { recursive: true });
  });

  const put = (name: string, words: string) => {
    const file = path.join(folder, name);

    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, words);
  };

  const read = (name: string) => readFileSync(path.join(folder, name), "utf8");

  const own = config({
    code: "src",
    catalogs: "languages",
    source: "en",
    adapter: () => lingui(),
    ...changes,
  });

  return {
    folder,
    /** Changes the config, also to something that no compiler would allow. */
    configure: (later: { [name: string]: unknown }) => {
      Object.assign(own, later);
    },
    put,
    read,
    code: (name: string, words: string) => {
      put(`src/${name}`, words);
    },
    get: (name: string) => {
      const json: unknown = JSON.parse(read(`languages/${name}.json`));

      if (!isRecord(json)) {
        throw new Error(`${name} holds no object`);
      }

      return json;
    },
    say: (language: string, catalog: { [id: string]: unknown }) => {
      put(`languages/${language}.json`, JSON.stringify(catalog));
    },
    /** Runs a command, and gives the lines that it wrote. */
    run: async (...given: string[]) => {
      const lines: string[] = [];

      const write = (text: string) => {
        lines.push(...text.split("\n"));
      };

      const code = await runCli(given, {
        folder,
        out: write,
        err: write,
        load: async () => ({ default: own }),
      });

      return { code, lines };
    },
  };
};
