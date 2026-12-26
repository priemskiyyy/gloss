import type { Shape } from "src/types/Shape";
import type { Trial } from "src/types/Trial";
import type { ValueKind } from "src/types/ValueKind";
import { markName } from "src/utils/internal/markName";

// For the numbers that a trial is not about.
const OTHERS = [7, 8, 9, 6, 4];
const MOMENT = new Date(Date.UTC(2026, 0, 31, 13, 5));

type Choices = [name: string, arm: string][];

const listChoices = ({ values, arms }: Shape) =>
  [...arms]
    .filter(([name]) => values.get(name) === "choice")
    .reduce<Choices[]>(
      (all, [name, own]) =>
        all.flatMap((choices) =>
          [...own].map((arm): Choices => [...choices, [name, arm]]),
        ),
      [[]],
    );

const listCounts = ({ values, forms }: Shape, numbers: number[]) => {
  const counted = [...values].flatMap(([name, kind]) => {
    if (kind !== "number") {
      return [];
    }

    // `=12 {A dozen}` is only seen with twelve.
    const exact = [...(forms.get(name) ?? [])].flatMap((form) => {
      if (!form.startsWith("=")) {
        return [];
      }

      return [Number.parseInt(form.slice(1), 10)];
    });

    return [...new Set([...numbers, ...exact])].map((count) => ({
      counted: name,
      count,
    }));
  });

  if (counted.length === 0) {
    return [{ counted: null, count: 0 }];
  }

  return counted;
};

/** Every set of values that shows another side of a text: each arm of each `select`, and each number with all of `numbers`. */
export const listTrials = (shape: Shape, numbers: number[]): Trial[] => {
  const names = [...shape.values.keys()];

  const readValue: {
    [Kind in ValueKind]: (name: string, count: number) => unknown;
  } = {
    number: (name, count) => {
      // Whoever sees "17" would take it for the 7 of another value.
      const others = OTHERS.filter((other) => !`${count}`.includes(`${other}`));

      return others[names.indexOf(name) % others.length];
    },
    moment: () => MOMENT,
    list: (name) => [markName(name)],
    text: markName,
    choice: markName,
  };

  return listChoices(shape).flatMap((choices) =>
    listCounts(shape, numbers).map(({ counted, count }): Trial => {
      const values = new Map<string, unknown>();

      for (const [name, kind] of shape.values) {
        values.set(name, readValue[kind](name, count));
      }

      for (const [name, arm] of choices) {
        values.set(name, arm);
      }

      if (counted !== null) {
        values.set(counted, count);
      }

      return {
        count,
        counted,
        arms: choices.map(([, arm]) => arm).join(" "),
        values: Object.fromEntries(values),
      };
    }),
  );
};
