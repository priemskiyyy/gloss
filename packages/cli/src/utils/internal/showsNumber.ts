import type { Said } from "src/types/Said";

/** Whether people see a number, in the digits of their language or in ours. i18next writes `{{count}}` as it is. */
export const showsNumber = (
  { words, language }: Pick<Said, "words" | "language">,
  number: unknown,
) =>
  typeof number === "number" &&
  (words.includes(new Intl.NumberFormat(language).format(number)) ||
    words.includes(`${number}`));
