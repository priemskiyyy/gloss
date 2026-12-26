import { listPlaces } from "src/utils/internal/listPlaces";

// The formatters of i18next that cannot say a date, and no formatter at all.
const NO_DATE = /^(?:number|currency|relativetime|list|$)/;
const NESTED = /\$t\(([^,)]+)(?:,([^)]*))?\)/g;
const FORMS = ["zero", "one", "two", "few", "many", "other"];

type Given = {
  catalog: Map<string, string>;
  values: { [name: string]: unknown };
};

const count = (text: string, piece: string) => text.split(piece).length - 1;

/** Whether somebody typed what i18next takes for another text. */
const canReach = (value: unknown): boolean => {
  if (Array.isArray(value)) {
    return value.some(canReach);
  }

  return typeof value === "string" && value.includes("$t(");
};

/** A date or a list needs somebody who writes it for people. JavaScript would write it as only a program does, or as a number of milliseconds. */
const checkPlaces = (text: string, { values }: Given) => {
  for (const { name, kind } of listPlaces(text)) {
    const value = values[name];

    if (kind === "" && Array.isArray(value)) {
      throw new Error(`{{${name}}} is a list, and the text does not say so`);
    }

    if (value instanceof Date && NO_DATE.test(kind)) {
      throw new Error(`{{${name}}} is a date, and the text does not say so`);
    }
  }
};

/** Throws where i18next would show code and say nothing: for a value that is not closed, a date, and another text that is not there or not right. */
export const checkText = (
  text: string,
  given: Given,
  /** The texts that led to this one. */
  above: string[] = [],
) => {
  const { catalog, values } = given;
  const hasCount = typeof values["count"] === "number";

  if (count(text, "{{") !== count(text, "}}")) {
    throw new Error("A {{ or a }} stands alone");
  }

  if (text.replaceAll(NESTED, "").includes("$t(")) {
    throw new Error("A $t( is never closed");
  }

  // When somebody typed `$t(`, i18next leaves those of the text alone too.
  if (text.includes("$t(") && Object.values(values).some(canReach)) {
    throw new Error("A value switches the $t( of the text off");
  }

  checkPlaces(text, given);

  for (const [, written = "", options = ""] of text.matchAll(NESTED)) {
    const id = written.trim();
    const isCounted = hasCount || options.includes("count");

    // Without the form it looks for, i18next takes `other`, and without that it shows the key.
    if (!catalog.has(id) && (!isCounted || !catalog.has(`${id}_other`))) {
      throw new Error("It asks for another text that is not there");
    }

    if (above.includes(id)) {
      throw new Error("It asks for itself");
    }

    const nested = [id, ...FORMS.map((form) => `${id}_${form}`)].flatMap(
      (one) => catalog.get(one) ?? [],
    );

    for (const words of nested) {
      checkText(words, given, [...above, id]);
    }
  }
};
