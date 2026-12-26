import { names } from "src/utils/internal/names";

const NAME = new RegExp(`[{<]\\s*-?\\s*(${names.value})`, "g");

/** The names of the values and the tags that a text may ask for. The forms of a choice are among them, which does no harm. */
export const listNames = (text: string) =>
  new Set(Array.from(text.matchAll(NAME), ([, name = ""]) => name));
