import type { Project } from "src/types/Project";
import type { Random } from "src/types/Random";

type Syntax = Project["syntax"];

const SIGNS: { [Name in Syntax]: [string, ...string[]] } = {
  icu: ["{", "}", "<", ">", "'", "#", ",", "/"],
  i18next: ["{", "}", "{{", "}}", "<", ">", ",", "/", "$t("],
};

// What somebody translates who does not know that it is code.
const CODE: [string, ...string[]] = [
  "plural",
  "select",
  "other",
  "one",
  "number",
  "count",
  "name",
  "link",
];

/** Does to a translation what people and models do to it: cuts it off, loses a brace, translates a word of the code. */
export const hurtWords = (
  words: string,
  { random, syntax }: { random: Random; syntax: Syntax },
) => {
  const signs = SIGNS[syntax];
  const place = random.below(words.length + 1);
  const before = words.slice(0, place);
  const after = words.slice(place);
  const far = after.slice(random.below(after.length + 1));

  const hurt: [() => string, ...(() => string)[]] = [
    () => before,
    () => after,
    () => before + random.pick(signs) + after,
    () => before + far,
    () => far + before,
    () => words.replace(random.pick(signs), ""),
    () => words.replaceAll(random.pick(CODE), "інше"),
    () => words + words,
    () => " ",
  ];

  return random.pick(hurt)();
};
