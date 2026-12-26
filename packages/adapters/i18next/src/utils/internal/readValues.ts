import { listPlaces } from "src/utils/internal/listPlaces";
import { Moment } from "src/utils/internal/Moment";

/** The values that are there, with every date as a `Moment`. The text of the code says which numbers are one. */
export const readValues = (
  values: { [name: string]: unknown },
  text: string,
) => {
  const moments = new Set(
    listPlaces(text).flatMap(({ name, kind }) => {
      if (!kind.startsWith("datetime")) {
        return [];
      }

      return [name];
    }),
  );

  return Object.fromEntries(
    Object.entries(values).flatMap(([name, value]) => {
      if (value === undefined || value === null) {
        return [];
      }

      if (
        value instanceof Date ||
        (typeof value === "number" && moments.has(name))
      ) {
        return [[name, new Moment(value)]];
      }

      return [[name, value]];
    }),
  );
};
