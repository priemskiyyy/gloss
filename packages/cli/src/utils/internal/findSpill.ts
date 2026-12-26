import type { Rehearsal } from "src/types/Rehearsal";
import { showsCode } from "src/utils/internal/showsCode";

const isEmpty = (value: unknown) =>
  [value].flat().every((one) => typeof one === "string" && one.trim() === "");

/** Says what is wrong with the words that somebody sees, or `null`. */
export const findSpill = (
  shown: string,
  {
    values,
    rehearsal: { needs, showsCode: isMeant },
  }: { values: { [name: string]: unknown }; rehearsal: Rehearsal },
) => {
  // A text that is only a name is empty when the name is.
  if (shown.trim() === "" && !Object.values(values).some(isEmpty)) {
    return "shows nothing";
  }

  if (!isMeant && showsCode(shown, { values, tags: needs.tags })) {
    return "shows code";
  }

  return null;
};
