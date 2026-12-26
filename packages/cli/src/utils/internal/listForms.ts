import { forms } from "src/utils/internal/forms";

// French has a form for a million, and Spanish and Italian do too. Nobody misses it.
const NUMBERS = [...Array(201).keys(), 0.5, 1.5];

/** The forms that a number may take in a language, for all numbers that people see every day. `except` are the numbers that a text says apart, as in `=1 {…}`. */
export const listForms = (
  language: string,
  except: Set<string> = new Set(),
) => {
  const rules = new Intl.PluralRules(language);

  const used = new Set<string>(
    NUMBERS.flatMap((number) => {
      if (except.has(`=${number}`)) {
        return [];
      }

      return [rules.select(number)];
    }),
  );

  return forms.filter((form) => used.has(form));
};
