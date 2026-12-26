import type { Remark } from "src/types/Remark";
import type { Shape } from "src/types/Shape";
import { listForms } from "src/utils/internal/listForms";
import { quoteAll } from "src/utils/internal/quoteAll";

const listNamed = (forms: Set<string>) =>
  [...forms].filter((form) => !form.startsWith("="));

/** Hebrew has a form for two, and says it like the others most of the time. */
const isOptional = (language: string, lost: string[]) =>
  new Intl.Locale(language).language === "he" &&
  lost.every((form) => form === "two");

/** Finds the forms of a number that a language has and the words do not. `needed` is `null` for a text in the code. */
export const judgeForms = (
  needed: Shape | null,
  own: Shape,
  {
    language,
    isShown,
  }: {
    language: string;
    /** Whether people see this number in the text that is translated. "Delete these files" is right for many. */
    isShown?: (name: string) => boolean;
  },
): Remark[] =>
  [...own.forms].flatMap(([name, forms]): Remark[] => {
    const lost = listForms(language, forms).filter((form) => !forms.has(form));

    if (lost.length === 0) {
      return [];
    }

    const source = listNamed(needed?.forms.get(name) ?? new Set());
    const named = listNamed(forms);
    const said = `{${name}} has no form ${quoteAll(lost)}`;

    // Whoever copied the forms of the source gives people "2 днів". With others, `other` may well cover the rest.
    const isCopy =
      source.length === named.length && source.every((form) => forms.has(form));

    if (isCopy && isShown?.(name) && !isOptional(language, lost)) {
      return [{ kind: "wrong", said }];
    }

    return [{ kind: "odd", said }];
  });
