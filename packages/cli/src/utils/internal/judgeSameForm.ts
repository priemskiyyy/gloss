import type { Remark } from "src/types/Remark";
import type { Shape } from "src/types/Shape";
import { listForms } from "src/utils/internal/listForms";

/** Tells when i18next has one text for all numbers, though the language counts in several ways. That is fine for "Step 3", and not for "3 days". */
export const judgeSameForm = (
  { values, forms }: Shape,
  { language, isSource }: { language: string; isSource: boolean },
): Remark[] => {
  if (
    !values.has("count") ||
    forms.has("count") ||
    listForms(language).length === 1
  ) {
    return [];
  }

  const said = "says every number with the same form";

  if (!isSource) {
    return [{ kind: "odd", said }];
  }

  return [
    {
      kind: "odd",
      said: `${said}. "gloss add ${language}" makes room for the others`,
    },
  ];
};
