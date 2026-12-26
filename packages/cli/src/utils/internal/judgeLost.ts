import type { Pair } from "src/types/Pair";
import type { Remark } from "src/types/Remark";
import type { Said } from "src/types/Said";
import type { Shape } from "src/types/Shape";
import type { ValueKind } from "src/types/ValueKind";
import { listForms } from "src/utils/internal/listForms";
import { markName } from "src/utils/internal/markName";
import { showsNumber } from "src/utils/internal/showsNumber";

/** The place where a value is lost: an arm, a number, or both when the arm shows it for other numbers. */
const tellPlace = (lost: Pair[], arm: Pair[]) => {
  const [first] = lost;

  if (first === undefined) {
    return [];
  }

  const { arms, count } = first.text.trial;

  if (lost.length === arm.length) {
    return [` with ${arms}`];
  }

  return [` with ${[arms, count].filter((one) => one !== "").join(" and ")}`];
};

/** "A day" is a good word for one, as long as the others have their number. */
const excuseCount = (
  lost: Pair[],
  { name, arm }: { name: string; arm: Pair[] },
) => {
  const isCounted = ({ text }: Pair) => text.trial.counted === name;

  if (lost.filter(isCounted).length === arm.filter(isCounted).length) {
    return lost;
  }

  return lost.filter((pair) => !isCounted(pair));
};

/** Finds the values that people see in the text and not in its translation, and says with what. */
export const judgeLost = ({
  needed,
  own,
  pairs,
}: {
  needed: Shape;
  own: Shape;
  pairs: Pair[];
}): Remark[] => {
  const byArms = [
    ...Map.groupBy(pairs, ({ text }) => text.trial.arms).values(),
  ];

  /** Nobody misses a value that only chose the words, but somebody may have forgotten it. */
  const judgeUnseen = (name: string, kind: ValueKind): Remark[] => {
    const hasOneForm = pairs.some(
      ({ words }) => listForms(words.language).length === 1,
    );

    if (own.values.has(name) || (kind === "number" && hasOneForm)) {
      return [];
    }

    return [{ kind: "odd", said: `says the same for every {${name}}` }];
  };

  return [...needed.values].flatMap(([name, kind]): Remark[] => {
    const tell = (place = ""): Remark => ({
      kind: "wrong",
      said: `lost {${name}}${place}`,
    });

    const isSeen = (said: Said) => {
      if (kind === "number") {
        return showsNumber(said, said.trial.values[name]);
      }

      return said.words.includes(markName(name));
    };

    // A date has no words that one could look for.
    if (kind === "moment" && !own.values.has(name)) {
      return [tell()];
    }

    if (!pairs.some(({ text }) => isSeen(text))) {
      return judgeUnseen(name, kind);
    }

    if (!pairs.some(({ words }) => isSeen(words))) {
      return [tell()];
    }

    return byArms.flatMap((all) => {
      const arm = all.filter(({ text }) => isSeen(text));
      const lost = arm.filter(({ words }) => !isSeen(words));

      return tellPlace(excuseCount(lost, { name, arm }), arm).map(tell);
    });
  });
};
