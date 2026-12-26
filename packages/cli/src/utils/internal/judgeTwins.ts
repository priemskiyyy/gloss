import type { Pair } from "src/types/Pair";
import type { Remark } from "src/types/Remark";
import type { Said } from "src/types/Said";
import { findTwins } from "src/utils/internal/findTwins";
import { showsCount } from "src/utils/internal/showsCount";

const getForm = ({ trial, language }: Said) =>
  new Intl.PluralRules(language).select(trial.count);

/** Says when 1 and 21 sound the same. For a text in the code, both sides of a pair are the text itself. */
export const judgeTwins = (
  pairs: Pair[],
  { isSource }: { isSource: boolean },
): Remark[] => {
  const twins = findTwins(pairs, ({ text: one }, { text: other }) => {
    // A text may well say "many" for all but one.
    if (isSource) {
      return getForm(one) === "other" || getForm(one) !== getForm(other);
    }

    return (
      one.words === other.words || (!showsCount(one) && !showsCount(other))
    );
  });

  if (twins === undefined) {
    return [];
  }

  return [
    { kind: "wrong", said: `says ${twins.join(" and ")} in the same words` },
  ];
};
