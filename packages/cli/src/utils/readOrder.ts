import { parseArgs } from "node:util";
import type { Command } from "src/types/Command";
import type { Order } from "src/types/Order";

const readTimes = (written: string) => {
  if (!/^[1-9]\d*$/.test(written)) {
    throw new Error(
      `"--times" is how many rounds, such as 10, and not "${written}".`,
    );
  }

  return Number.parseInt(written, 10);
};

const readCommand = (
  name: string,
  rest: string[],
  {
    times,
    seed,
    prune,
  }: {
    times?: string | undefined;
    seed?: string | undefined;
    prune: boolean;
  },
): Command => {
  const [first, ...others] = rest;

  if (prune && name !== "extract") {
    throw new Error('"--prune" is only for "gloss extract".');
  }

  if (name === "stress") {
    return {
      type: name,
      languages: rest,
      times: readTimes(times ?? "10"),
      seed: seed ?? "gloss",
    };
  }

  if (times !== undefined || seed !== undefined) {
    throw new Error('"--times" and "--seed" are only for "gloss stress".');
  }

  if (name === "check" || name === "translate") {
    return { type: name, languages: rest };
  }

  if (name === "extract" || name === "keyless") {
    if (first !== undefined) {
      throw new Error(
        `"${name}" is about all languages, so it takes no "${first}".`,
      );
    }

    if (name === "extract") {
      return { type: name, isPruning: prune };
    }

    return { type: name };
  }

  if (name !== "add" && name !== "approve") {
    throw new Error(`There is no command "${name}".`);
  }

  if (first === undefined) {
    throw new Error(`Which language? Write it as in "gloss ${name} uk".`);
  }

  if (name === "add") {
    return { type: name, languages: rest };
  }

  return { type: name, language: first, texts: others };
};

/** Reads what somebody typed behind `gloss`. It throws when that is no order. */
export const readOrder = (given: string[]): Order => {
  const { values, positionals } = parseArgs({
    args: given,
    allowPositionals: true,
    options: {
      config: { type: "string", default: "gloss.config.ts" },
      json: { type: "boolean", default: false },
      times: { type: "string" },
      seed: { type: "string" },
      prune: { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });

  const [name = "help", ...rest] = positionals;

  if (values.help || name === "help") {
    return { type: "help" };
  }

  return {
    type: "run",
    command: readCommand(name, rest, values),
    file: values.config,
    isJson: values.json,
  };
};
