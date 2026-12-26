import type { Values } from "@priemskiyyy/gloss";
import type { Demand } from "src/types/Demand";
import { isMoment } from "src/utils/internal/isMoment";

/** Throws where a text lost the `, date` of a place. JavaScript would write the date there as only a program does, or a number of milliseconds. */
export const checkMoments = (
  demands: Demand[],
  { values, readSource }: { values: Values; readSource: () => Demand[] },
) => {
  const plain = demands.filter(
    (demand) =>
      !isMoment(demand) &&
      demand.kind !== "select" &&
      (typeof values[demand.name] === "number" ||
        values[demand.name] instanceof Date),
  );

  if (plain.length === 0) {
    return;
  }

  const moments = readSource().filter(isMoment);

  for (const { name } of plain) {
    if (
      values[name] instanceof Date ||
      moments.some((moment) => moment.name === name)
    ) {
      throw new Error(`{${name}} is a date, and the text does not say so`);
    }
  }
};
