import type { ValueKind } from "src/types/ValueKind";
import { createShape } from "src/utils/internal/createShape";

const VALUE = /\{\{-?([^{},]+)(?:,([^{}]*))?\}\}/g;

const readKind = (name: string, format: string): ValueKind => {
  if (
    name === "count" ||
    ["number", "currency", "relativetime"].includes(format)
  ) {
    return "number";
  }

  if (format === "datetime") {
    return "moment";
  }

  if (format === "list") {
    return "list";
  }

  return "text";
};

/** What a text of i18next needs. Its forms are not in the text, as each has an id of its own. */
export const readI18nextShape = (text: string) => {
  const { shape, addValue, addTags } = createShape();

  for (const [, written = "", options = ""] of text.matchAll(VALUE)) {
    const name = written.trim();
    const [format = ""] = options.trim().split(/\W/, 1);

    addValue(name, readKind(name, format));
  }

  addTags(text);

  return shape;
};
