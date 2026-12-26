import type { Pair } from "src/types/Pair";
import { showsCount } from "src/utils/internal/showsCount";

/**
 * Finds two numbers that people cannot tell apart, though the translation says other numbers aloud. A form stands for many numbers: `one {a day ago}` is also said for 21 days in Ukrainian, and for none in French.
 *
 * `isMeant` says whether two of them are alike on purpose.
 */
export const findTwins = (
  pairs: Pair[],
  isMeant: (one: Pair, other: Pair) => boolean,
) => {
  // Nobody counts one and a half apart from one.
  const whole = pairs.filter(({ words }) =>
    Number.isInteger(words.trial.count),
  );

  for (const [index, one] of whole.entries()) {
    const { arms, count, counted } = one.words.trial;

    const isAlike = ({ words: { trial } }: Pair) =>
      trial.arms === arms && trial.counted === counted;

    const others = whole.filter(isAlike);

    const twin = whole
      .slice(index + 1)
      .find(
        (other) =>
          isAlike(other) &&
          other.words.words === one.words.words &&
          !isMeant(one, other),
      );

    if (twin !== undefined && others.some(({ words }) => showsCount(words))) {
      return [count, twin.words.trial.count];
    }
  }

  return undefined;
};
