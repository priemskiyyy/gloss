import type { Call } from "src/types/Call";
import type { FoundText } from "src/types/FoundText";
import type { Project } from "src/types/Project";
import { listForeign } from "src/utils/internal/listForeign";
import { readCode } from "src/utils/internal/readCode";
import ts from "typescript";

const tellUnread = (
  { node, texts }: Call,
  { place, hasKeys }: { place: string; hasKeys: boolean },
) => {
  if (texts !== null) {
    return [];
  }

  const [, second] = node.arguments;

  // `t("Cart.title")` and `t("Cart.title", { sum })` are how i18next writes it.
  if (
    hasKeys &&
    (second === undefined || ts.isObjectLiteralExpression(second))
  ) {
    return [
      `${place} has a key and no text. Write the text next to it, as in t("Cart.title", "Cart")`,
    ];
  }

  return [
    `${place} is put together while the app runs, so nobody can translate it`,
  ];
};

const addOnce = (all: string[], one: string) => {
  if (!all.includes(one)) {
    all.push(one);
  }
};

/** The texts in the code by their ids, and what nobody could translate. */
export const collectTexts = (project: Project) => {
  const texts = new Map<string, FoundText & { place: string }>();
  const problems: string[] = [];

  for (const { name, words, calls } of readCode(project)) {
    problems.push(...listForeign(words, name));

    for (const call of calls) {
      const { texts: found, line, note } = call;
      const place = `${name}:${line}`;

      problems.push(...tellUnread(call, { place, hasKeys: project.hasKeys }));

      for (const { id, text } of found ?? []) {
        const known = texts.get(id) ?? { text, notes: [], files: [], place };

        if (known.text !== text) {
          problems.push(`${place}: "${id}" has another text at ${known.place}`);
        }

        if (note !== null) {
          addOnce(known.notes, note);
        }

        addOnce(known.files, name);
        texts.set(id, known);
      }
    }
  }

  return { texts, problems };
};
