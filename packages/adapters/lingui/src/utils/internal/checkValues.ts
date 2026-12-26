import type { Values } from "@priemskiyyy/gloss";
import type { Demand } from "src/types/Demand";
import { isMoment } from "src/utils/internal/isMoment";

const isNumber = (value: unknown) =>
  (typeof value === "number" && !Number.isNaN(value)) ||
  (typeof value === "string" &&
    value.trim() !== "" &&
    !Number.isNaN(Number(value)));

const isRight = (demand: Demand, value: unknown) => {
  const { kind, forms } = demand;

  if (kind === null || isMoment(demand)) {
    return true;
  }

  if (kind === "select") {
    return forms.includes("other") || forms.includes(String(value));
  }

  return (
    ["plural", "selectordinal", "number"].includes(kind) && isNumber(value)
  );
};

/** Throws where Lingui would leave an empty place or show code: for a value that is not there, a form that is missing, and a kind that nobody knows. */
export const checkValues = (demands: Demand[], values: Values) => {
  for (const demand of demands) {
    const { name, kind } = demand;
    const value = Object.hasOwn(values, name) ? values[name] : undefined;

    if (value === undefined || value === null) {
      throw new Error(`There is no value for {${name}}`);
    }

    if (!isRight(demand, value)) {
      throw new Error(`The value of {${name}} does not fit ${kind}`);
    }
  }
};
