import type { Tag } from "src/types/internal/Tag";
import type { Values } from "src/types/Values";
import { isRecord } from "src/utils/common/isRecord";
import { stripMarks } from "src/utils/internal/stripMarks";

const isTag = <Node>(value: unknown): value is Tag<Node> =>
  typeof value === "function";

// What a text can say. `NaN` and a date that is none would show as code.
const canBeSaid = (value: unknown): boolean => {
  if (Array.isArray(value)) {
    return value.every(canBeSaid);
  }

  if (value instanceof Date) {
    return !Number.isNaN(value.getTime());
  }

  return (
    ["string", "bigint", "boolean"].includes(typeof value) ||
    (typeof value === "number" && !Number.isNaN(value))
  );
};

/** Tells the tags from the values, and names the values that cannot be said. The types refuse those, but an answer of a server knows no types. */
export const sortValues = <Node>(given: unknown, needed: Set<string>) => {
  const source: Values = isRecord(given) ? given : {};
  const tags = new Map<string, Tag<Node>>();
  const values: [name: string, value: unknown][] = [];
  const wrong: string[] = [];

  // The name of a user may be a getter of its class, which no list of its fields shows. What every object has is no value.
  const inherited = Array.from(needed).filter(
    (name) => name in source && !(name in Object.prototype),
  );

  for (const name of new Set([...Object.keys(source), ...inherited])) {
    const value = source[name];
    const isNeeded = needed.has(name);

    if (typeof value === "string") {
      values.push([name, stripMarks(value)]);
    } else if (canBeSaid(value)) {
      values.push([name, value]);
    } else if (isNeeded && isTag<Node>(value)) {
      tags.set(name, value);
    } else if (isNeeded) {
      wrong.push(name);
    }
  }

  // Unlike an assignment, this takes a value named `__proto__` for one.
  return { tags, values: Object.fromEntries(values), wrong };
};
