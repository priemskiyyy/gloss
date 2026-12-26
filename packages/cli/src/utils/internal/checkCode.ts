import type { Entries } from "src/types/Entries";
import type { Finding } from "src/types/Finding";
import type { FoundText } from "src/types/FoundText";
import type { Lock } from "src/types/Lock";
import type { Project } from "src/types/Project";
import { createCodeJudge } from "src/utils/createCodeJudge";
import { isOutdated } from "src/utils/internal/isOutdated";

const find = (said: string): Finding => ({
  kind: "code",
  language: null,
  id: null,
  text: null,
  words: null,
  said,
});

/** Goes through the texts in the code. They are the first translation, and may be broken too. */
export const checkCode = (
  project: Project,
  {
    texts,
    problems,
    lock,
    forms,
  }: {
    texts: Map<string, FoundText>;
    problems: string[];
    lock: Lock;
    forms: Entries;
  },
): Finding[] => {
  const { source: language } = project;
  const judge = createCodeJudge(project, forms);

  return [
    ...problems.map(find),
    ...(isOutdated(texts, lock)
      ? [find('the code changed. Run "gloss extract"')]
      : []),
    ...[...texts].flatMap(([id, { text }]) =>
      judge({ id, text }).map(({ kind, said }): Finding => ({
        kind,
        language,
        id,
        text,
        words: null,
        said,
      })),
    ),
  ];
};
