/** A text as its pairs of letters, which is how two texts are compared. */
export const countPairs = (text: string) => {
  const small = text.toLowerCase();
  const pairs = new Map<string, number>();

  for (let start = 0; start < small.length - 1; start += 1) {
    const pair = small.slice(start, start + 2);

    pairs.set(pair, (pairs.get(pair) ?? 0) + 1);
  }

  return pairs;
};
