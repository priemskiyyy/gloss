import type { Pair } from "src/types/Pair";
import type { Remark } from "src/types/Remark";
import type { Shape } from "src/types/Shape";
import { judgeLost } from "src/utils/internal/judgeLost";
import { judgeTwins } from "src/utils/internal/judgeTwins";

const BRACE = "it shows a brace";

const explain = (fault: string) => {
  if (fault.startsWith(BRACE)) {
    return "shows a brace. An apostrophe before { switches it off";
  }

  return fault;
};

/** Compares what people see, once a text and its translation were said aloud. */
export const judgeSaid = (given: {
  needed: Shape;
  own: Shape;
  pairs: Pair[];
}): Remark[] => {
  const { pairs } = given;

  const faults = pairs.flatMap(({ text, words }) =>
    words.faults.filter((fault) => !text.faults.includes(fault)),
  );

  return [
    ...judgeLost(given),
    ...faults.map((fault): Remark => ({ kind: "wrong", said: explain(fault) })),
    ...judgeTwins(pairs, { isSource: false }),
  ];
};
