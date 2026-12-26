import type { Entries } from "src/types/Entries";
import { attempt } from "src/utils/internal/attempt";
import { isRecord } from "src/utils/internal/isRecord";

const PAIR = /"(\d+)"\s*:\s*("(?:[^"\\]|\\.)*")/g;

const parse = (json: string) =>
  attempt(() => {
    const value: unknown = JSON.parse(json);

    return value;
  });

const listWords = (json: { [name: string]: unknown }) =>
  Object.entries(json).flatMap(([name, words]): [string, string][] => {
    if (typeof words !== "string") {
      return [];
    }

    return [[name, words]];
  });

/** An answer that was cut off, or that has a mistake in it, was paid for too. This finds every pair in it that is whole. */
const listPairs = (said: string) =>
  [...said.matchAll(PAIR)].flatMap(([, name = "", json = ""]) => {
    const words = parse(json);

    if (words.isBroken) {
      return [];
    }

    return listWords({ [name]: words.value });
  });

/** Finds the JSON in what a language model said, and the words in it. Most models write something around it, and some put it into another object. */
export const readAnswer = (said: string): Entries => {
  const json = parse(said.slice(said.indexOf("{"), said.lastIndexOf("}") + 1));

  if (json.isBroken || !isRecord(json.value)) {
    return new Map(listPairs(said));
  }

  const [inside, ...others] = Object.values(json.value);

  if (isRecord(inside) && others.length === 0) {
    return new Map(listWords(inside));
  }

  return new Map(listWords(json.value));
};
