import path from "node:path";
import type { Config } from "src/types/Config";
import type { Project } from "src/types/Project";
import { isRecord } from "src/utils/internal/isRecord";
import { readLanguage } from "src/utils/internal/readLanguage";

const listMistakes = (config: { [name: string]: unknown }) => {
  const expected = [
    ["code", "string", 'a folder, such as "src"'],
    ["catalogs", "string", 'a folder, such as "src/languages"'],
    ["source", "string", 'a language, such as "en"'],
    ["adapter", "function", "a function that makes your adapter"],
  ] satisfies [string, string, string][];

  const { model, batch = 1, keys = false } = config;

  return [
    ...expected.flatMap(([name, type, meaning]) => {
      if (typeof config[name] === type) {
        return [];
      }

      return [`"${name}" is ${meaning}`];
    }),
    ...(model === undefined || typeof model === "function"
      ? []
      : ['"model" is a function that translates']),
    ...(typeof keys === "boolean" ? [] : ['"keys" is true or false']),
    ...(typeof batch === "number" && Number.isInteger(batch) && batch > 0
      ? []
      : ['"batch" is how many texts the model gets at once, such as 100']),
  ];
};

const isConfig = (config: {
  [name: string]: unknown;
}): config is Config & {
  [name: string]: unknown;
} => listMistakes(config).length === 0;

/** Reads what a `gloss.config.ts` exports. It throws when that is no config, and says what is missing. */
export const readProject = (loaded: unknown, file: string): Project => {
  const config = isRecord(loaded) ? loaded["default"] : undefined;

  if (!isRecord(config)) {
    throw new Error(`${file} exports no config by default.`);
  }

  if (!isConfig(config)) {
    throw new Error(`${file}: ${listMistakes(config).join(", and ")}.`);
  }

  const {
    code,
    catalogs,
    source,
    adapter,
    keys = false,
    model,
    batch = 100,
  } = config;

  const folder = path.dirname(file);

  return {
    code: path.resolve(folder, code),
    catalogs: path.resolve(folder, catalogs),
    source: readLanguage(source),
    adapter,
    syntax: adapter().syntax,
    hasKeys: keys,
    model,
    batch,
  };
};
