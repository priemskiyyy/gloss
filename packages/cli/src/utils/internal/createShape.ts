import { listTags } from "@priemskiyyy/gloss/tools";
import type { Shape } from "src/types/Shape";
import type { ValueKind } from "src/types/ValueKind";

// A value may be used twice, as in `{n, plural, …}` and `{n}`. What asks for more comes later.
const RANKS: { [Kind in ValueKind]: number } = {
  text: 0,
  list: 1,
  choice: 2,
  moment: 3,
  number: 4,
};

/** A shape with nothing in it, and how to fill it. */
export const createShape = () => {
  const shape: Shape = {
    values: new Map(),
    tags: new Set(),
    arms: new Map(),
    forms: new Map(),
  };

  return {
    shape,
    addValue: (name: string, kind: ValueKind) => {
      const known = shape.values.get(name);

      if (known === undefined || RANKS[kind] > RANKS[known]) {
        shape.values.set(name, kind);
      }
    },
    addTags: (words: string) => {
      for (const name of listTags(words)) {
        shape.tags.add(name);
      }
    },
    addArm: (kind: "arms" | "forms", name: string, arm: string) => {
      const own = shape[kind].get(name) ?? new Set();

      shape[kind].set(name, own.add(arm));
    },
  };
};
