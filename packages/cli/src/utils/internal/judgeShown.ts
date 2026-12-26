import type { Project } from "src/types/Project";
import type { Remark } from "src/types/Remark";
import type { Said } from "src/types/Said";
import { tellWrong } from "src/utils/internal/tellWrong";
import { match } from "ts-pattern";

// Whoever writes `'{{name}}'` tells people what to type. With one brace it was meant as a value.
const MEANT = /\{\s*([^\s{}]+)\s*\}(?!\})/g;

const explain = (name: string, syntax: Project["syntax"]) =>
  match(syntax)
    .with("icu", () => "An apostrophe before { switches it off")
    .with("i18next", () => `It is {{${name}}} here`)
    .exhaustive();

/** Tells what people read in a text of the code though nobody meant it. */
export const judgeShown = (
  { words, faults }: Said,
  { text, syntax }: { text: string; syntax: Project["syntax"] },
): Remark[] => {
  const tellMeant = () =>
    Array.from(words.matchAll(MEANT)).flatMap(
      ([shown, name = ""]): Remark[] => {
        // `'{' and '}'` shows two braces on purpose, and no name between them.
        if (!text.includes(shown)) {
          return [];
        }

        return [
          {
            kind: "odd",
            said: `shows ${shown} as it stands, and no value. ${explain(name, syntax)}`,
          },
        ];
      },
    );

  return faults.flatMap((fault): Remark[] => {
    if (fault.startsWith("it shows a brace")) {
      return tellMeant();
    }

    // `&apos;` is a sign in JSX, and only letters in a text.
    if (fault.startsWith("it shows a sign of HTML")) {
      return [{ kind: "odd", said: fault }];
    }

    if (fault.startsWith("a tag does not")) {
      return [tellWrong(`${fault}. To show one, pass it as a value`)];
    }

    return [];
  });
};
