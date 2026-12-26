// Lehmer's generator. Its numbers fit exactly into a JavaScript number, and are the same everywhere.
const FACTOR = 48_271;
const SIZE = 2_147_483_647;

/**
 * Chance that can be repeated: the same seed brings the same numbers on every machine.
 *
 * @example
 * const random = createRandom("gloss");
 *
 * random.pick(["uk", "de"]);
 */
export const createRandom = (seed: string) => {
  let state = 1;

  for (const byte of new TextEncoder().encode(seed)) {
    state = ((state * 31 + byte) % (SIZE - 1)) + 1;
  }

  /** A whole number from 0 up to this one, which never comes. */
  const below = (end: number) => {
    state = (state * FACTOR) % SIZE;

    return Math.floor((state / SIZE) * end);
  };

  return {
    below,
    /** One of these. There has to be one. */
    pick: <Value>([first, ...others]: [Value, ...Value[]]) =>
      others[below(others.length + 1) - 1] ?? first,
  };
};
