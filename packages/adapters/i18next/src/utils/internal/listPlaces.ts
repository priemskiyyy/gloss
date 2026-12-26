const PLACE = /\{\{-?([^,{}]+)(?:,([^{}]*))?\}\}/g;

/** The places of a text for a value, and how it is written there: `{{at, datetime}}`. */
export const listPlaces = (text: string) =>
  Array.from(text.matchAll(PLACE), ([, name = "", kind = ""]) => ({
    name: name.trim(),
    kind: kind.trim(),
  }));
