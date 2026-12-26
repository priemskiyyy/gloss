/** `"few", "many"` */
export const quoteAll = (names: string[]) =>
  names.map((name) => `"${name}"`).join(", ");
