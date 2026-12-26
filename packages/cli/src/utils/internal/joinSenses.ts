import type { Sense } from "src/types/Sense";
import { joinWords } from "src/utils/internal/joinWords";

const isAlike = (one: Sense, other: Sense) =>
  [...one.words].every(([language, entries]) => {
    const others = other.words.get(language);

    return others === undefined || joinWords(others) === joinWords(entries);
  });

/** Puts the keys together that every language translates in the same way. What is not translated yet goes with the others. */
export const joinSenses = (senses: Sense[]) => {
  const joined: Sense[] = [];

  // Whoever has the most words comes first, so that a key without any does not decide.
  for (const sense of senses.toSorted(
    (one, other) => other.words.size - one.words.size,
  )) {
    const known = joined.find((one) => isAlike(one, sense));

    if (known === undefined) {
      joined.push({ keys: [...sense.keys], words: new Map(sense.words) });
      continue;
    }

    known.keys.push(...sense.keys);

    for (const [language, entries] of sense.words) {
      known.words.set(language, entries);
    }
  }

  return joined;
};
