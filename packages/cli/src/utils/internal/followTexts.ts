import { countPairs } from "src/utils/internal/countPairs";

type Old = { id: string; text: string; files: string[]; isGone: boolean };
type Fresh = { id: string; text: string; files: string[] };
type Match = { id: string; isShared: boolean };

// Below it, two texts have little more in common than their language.
const LEAST_SCORE = 0.7;
const SAME_FILE = 0.1;
const LEAST_LENGTH = 3;
const MOST_LONGER = 1.9;
// Another text may have taken the best one.
const MOST_CHOICES = 5;

const byScore = (one: { score: number }, other: { score: number }) =>
  other.score - one.score;

const isNear = (one: { files: string[] }, other: { files: string[] }) =>
  one.files.some((file) => other.files.includes(file));

/** A text that is almost twice as long is another text. */
const isLikeLong = (one: string, other: string) =>
  one.length <= other.length * MOST_LONGER &&
  other.length <= one.length * MOST_LONGER;

/** The very same text under another id: one that is gone first, and first one from the same file. */
const followSame = (fresh: Fresh[], old: Old[]) => {
  const matches = new Map<string, Match>();
  const taken = new Set<string>();
  const byText = Map.groupBy(old, ({ text }) => text);

  for (const one of fresh) {
    const same = byText.get(one.text) ?? [];
    const free = same.filter(({ id, isGone }) => isGone && !taken.has(id));

    const [best] = [free, same].flatMap((all) => [
      ...all.filter((other) => isNear(one, other)),
      ...all,
    ]);

    if (best !== undefined) {
      matches.set(one.id, { id: best.id, isShared: !free.includes(best) });
      taken.add(best.id);
    }
  }

  return { matches, taken };
};

/** The old texts that are most like each new one. An index by letters does the work, as four thousand texts make sixteen million pairs. */
const listAlike = (fresh: Fresh[], gone: Old[]) => {
  const all = gone.map((old) => ({ old, shared: 0 }));

  const index = new Map<
    string,
    { place: (typeof all)[number]; count: number }[]
  >();

  for (const place of all) {
    for (const [pair, count] of countPairs(place.old.text)) {
      const places = index.get(pair) ?? [];

      places.push({ place, count });
      index.set(pair, places);
    }
  }

  return fresh.flatMap((one) => {
    for (const place of all) {
      place.shared = 0;
    }

    for (const [pair, count] of countPairs(one.text)) {
      for (const { place, count: other } of index.get(pair) ?? []) {
        place.shared += Math.min(count, other);
      }
    }

    return all
      .flatMap(({ old, shared }) => {
        const same = (2 * shared) / (one.text.length + old.text.length - 2);

        // Most have nothing in common, and need no look at their files.
        if (same < LEAST_SCORE - SAME_FILE || !isLikeLong(one.text, old.text)) {
          return [];
        }

        const score = same + (isNear(one, old) ? SAME_FILE : 0);

        if (score < LEAST_SCORE) {
          return [];
        }

        return [{ one, old, score }];
      })
      .toSorted(byScore)
      .slice(0, MOST_CHOICES);
  });
};

/** Finds the old id of each new text, so that its translations come along. The very same text first, then the ones that are most alike. */
export const followTexts = (fresh: Fresh[], old: Old[]) => {
  const { matches, taken } = followSame(fresh, old);

  const alike = listAlike(
    fresh.filter(
      ({ id, text }) => !matches.has(id) && text.length >= LEAST_LENGTH,
    ),
    old.filter(({ id, isGone }) => isGone && !taken.has(id)),
  ).toSorted(byScore);

  for (const { one, old: other } of alike) {
    if (!matches.has(one.id) && !taken.has(other.id)) {
      matches.set(one.id, { id: other.id, isShared: false });
      taken.add(other.id);
    }
  }

  return matches;
};
