import type { Gap } from "src/types/Gap";

/** Cuts the gaps into pieces of about this size. The forms of one text stay together, as they are only right together. */
export const splitGaps = (gaps: Gap[], size: number) => {
  const pieces: Gap[][] = [];

  for (const group of Map.groupBy(gaps, ({ message }) => message.id).values()) {
    const last = pieces.at(-1);

    if (last === undefined || last.length + group.length > size) {
      pieces.push([...group]);
    } else {
      last.push(...group);
    }
  }

  return pieces;
};
