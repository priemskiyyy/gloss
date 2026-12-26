import { listForms } from "src/utils/internal/listForms";
import { listNumbers } from "src/utils/internal/listNumbers";

/** `one (1, 21), few (2, 3, 22), many (0, 5, 11, 100), other (1.5)`, so that nobody has to know the rules of a language by heart. */
export const describeForms = (language: string) => {
  const rules = new Intl.PluralRules(language);
  const examples = listNumbers(language);

  return listForms(language)
    .map((form) => {
      const numbers = examples.filter(
        (number) => rules.select(number) === form,
      );

      return `${form} (${numbers.join(", ")})`;
    })
    .join(", ");
};
