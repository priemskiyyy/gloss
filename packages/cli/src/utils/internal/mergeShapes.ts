import type { Shape } from "src/types/Shape";
import type { ValueKind } from "src/types/ValueKind";

const mergeValues = (needed: Shape["values"], own: Shape["values"]) => {
  const values = new Map<string, ValueKind>([...own, ...needed]);

  for (const [name, kind] of own) {
    // Some languages count what another one only shows.
    if (kind === "number" && needed.get(name) === "text") {
      values.set(name, kind);
    }
  }

  return values;
};

/** What to hand over so that both the text and its translation can be said. */
export const mergeShapes = (needed: Shape, own: Shape): Shape => ({
  tags: needed.tags,
  values: mergeValues(needed.values, own.values),
  arms: new Map([...own.arms, ...needed.arms]),
  forms: new Map(
    [...own.forms, ...needed.forms].map(([name]) => [
      name,
      new Set([
        ...(own.forms.get(name) ?? []),
        ...(needed.forms.get(name) ?? []),
      ]),
    ]),
  ),
});
