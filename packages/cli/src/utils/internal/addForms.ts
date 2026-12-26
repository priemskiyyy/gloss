import type { Entries } from "src/types/Entries";
import type { Shape } from "src/types/Shape";

const FORM = /_(zero|one|two|few|many|other)$/;

/** i18next writes the forms of a number into the ids. Adds them to a shape, as if they stood in the text. */
export const addForms = (shape: Shape, entries: Entries): Shape => {
  const forms = [...entries.keys()].flatMap(
    (entry) => FORM.exec(entry)?.[1] ?? [],
  );

  if (forms.length === 0) {
    return shape;
  }

  return { ...shape, forms: new Map([["count", new Set(forms)]]) };
};
