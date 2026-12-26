import type { Remark } from "src/types/Remark";
import type { Shape } from "src/types/Shape";
import type { ValueKind } from "src/types/ValueKind";
import { listForms } from "src/utils/internal/listForms";
import { quoteAll } from "src/utils/internal/quoteAll";
import { tellWrong } from "src/utils/internal/tellWrong";
import { match, P } from "ts-pattern";

const judgeKind = (
  name: string,
  {
    needed,
    own,
    hasForms,
  }: { needed: ValueKind; own: ValueKind; hasForms: boolean },
): Remark[] => {
  if (needed === "text" && own === "number") {
    return [
      {
        kind: "odd",
        said: `counts {${name}}, and the code only shows it. Does it always hand over a number?`,
      },
    ];
  }

  if (own !== "text") {
    return [];
  }

  if (needed === "choice") {
    return [tellWrong(`shows {${name}} as the code writes it`)];
  }

  if (hasForms) {
    return [{ kind: "odd", said: `says every {${name}} with the same form` }];
  }

  return match(needed)
    .returnType<Remark[]>()
    .with(P.union("moment", "number"), () => [
      { kind: "odd", said: `shows {${name}} without its format` },
    ])
    .with(P.union("text", "list"), () => [])
    .exhaustive();
};

const judgeArms = (name: string, needed: Set<string>, own: Set<string>) => {
  const remarks: Remark[] = [];
  const strange = [...own].filter((arm) => !needed.has(arm));
  const lost = [...needed].filter((arm) => !own.has(arm));

  if (strange.length > 0) {
    remarks.push({
      kind: "wrong",
      said: `the code knows no ${quoteAll(strange)} for {${name}}. Names in a select are not translated`,
    });
  }

  if (lost.length > 0) {
    remarks.push({
      kind: "odd",
      said: `{${name}} has no arm ${quoteAll(lost)}`,
    });
  }

  return remarks;
};

/** Compares what a translation needs with what its text does. Values, tags, and the arms of each `select`. */
export const judgeShape = (
  needed: Shape,
  own: Shape,
  language: string,
): Remark[] => {
  const hasOneForm = listForms(language).length === 1;

  return [
    ...[...own.values].flatMap(([name, kind]) => {
      const asked = needed.values.get(name);

      if (asked === undefined) {
        return [tellWrong(`does not know {${name}}`)];
      }

      return judgeKind(name, {
        needed: asked,
        own: kind,
        hasForms: needed.forms.has(name) && !hasOneForm,
      });
    }),
    ...[...needed.tags].flatMap((tag) => {
      if (own.tags.has(tag)) {
        return [];
      }

      return [tellWrong(`lost <${tag}>`)];
    }),
    ...[...own.tags].flatMap((tag) => {
      if (needed.tags.has(tag)) {
        return [];
      }

      return [tellWrong(`does not know <${tag}>`)];
    }),
    ...[...own.arms].flatMap(([name, arms]) => {
      // A value that nobody knows is told above.
      if (!needed.values.has(name)) {
        return [];
      }

      return judgeArms(name, needed.arms.get(name) ?? new Set(), arms);
    }),
  ];
};
