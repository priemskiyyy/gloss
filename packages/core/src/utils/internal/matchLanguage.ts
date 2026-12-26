import type { Wanted } from "src/types/Wanted";

// One language with two codes. A browser in Norway asks for `nb`, and Android says `iw` for Hebrew.
const same = new Map([
  ["nb", "no"],
  ["nn", "no"],
  ["iw", "he"],
  ["in", "id"],
  ["ji", "yi"],
  ["tl", "fil"],
]);

// Chinese is written in two ways, and the region says in which.
const traditional = new Set(["tw", "hk", "mo"]);

const split = (tag: string) => tag.toLowerCase().split(/[-_]/);

const getBase = (tag: string) => {
  const [base = ""] = split(tag);

  return same.get(base) ?? base;
};

const getScript = (tag: string) => {
  const [, ...parts] = split(tag);
  const written = parts.find((part) => /^[a-z]{4}$/.test(part));

  if (written !== undefined || getBase(tag) !== "zh") {
    return written;
  }

  if (parts.some((part) => traditional.has(part))) {
    return "hant";
  }

  return "hans";
};

/** `uk-UA,uk;q=0.9,en;q=0.8` is what a browser sends. */
const readHeader = (header: string) =>
  header
    .split(",")
    .flatMap((part) => {
      const [tag = "", ...parameters] = part.split(";");
      const weight = parameters.join(";").match(/^\s*q\s*=\s*([\d.]+)/i)?.[1];

      return [{ tag, weight: Number(weight ?? 1) }];
    })
    .sort((one, other) => other.weight - one.weight)
    .flatMap(({ tag, weight }) => {
      if (weight === 0) {
        return [];
      }

      return [tag];
    });

const listWanted = (wanted: Wanted) => {
  if (typeof wanted === "string") {
    return readHeader(wanted);
  }

  return Array.from(wanted ?? []);
};

// No browser sends a longer tag. A header comes from anybody, and a very long tag would take seconds to read.
const LONGEST = 35;

const findBest = <Id extends string>(tag: string, ids: Id[]) => {
  if (tag.length > LONGEST) {
    return null;
  }

  const near = ids.filter((id) => getBase(id) === getBase(tag));
  const written = near.filter((id) => getScript(id) === getScript(tag));
  const candidates = written.length > 0 ? written : near;
  const parts = split(tag);

  // "de-AT" is served by "de-AT", then by "de", and "pt-PT" better by "pt-BR" than by English.
  for (let length = parts.length; length > 0; length -= 1) {
    const wanted = parts.slice(0, length).join("-");
    const found = candidates.find((id) => split(id).join("-") === wanted);

    if (found !== undefined) {
      return found;
    }
  }

  return candidates[0] ?? null;
};

/** The language of yours that fits best, or `null` when none does. */
export const matchLanguage = <Id extends string>(
  wanted: Wanted,
  ids: Id[],
): Id | null => {
  for (const tag of listWanted(wanted)) {
    const best = findBest(tag.trim(), ids);

    if (best !== null) {
      return best;
    }
  }

  return null;
};
