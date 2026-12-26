import type { Coverage } from "src/types/Coverage";
import type { Entries } from "src/types/Entries";
import type { Finding } from "src/types/Finding";
import type { Lock } from "src/types/Lock";
import type { Project } from "src/types/Project";
import { createComparer } from "src/utils/createComparer";
import { isWaiting } from "src/utils/internal/isWaiting";
import { joinWords } from "src/utils/internal/joinWords";
import { listOpen } from "src/utils/internal/listOpen";
import { pickEntries } from "src/utils/internal/pickEntries";
import { quoteAll } from "src/utils/internal/quoteAll";

/** Goes through all texts of one language. */
export const checkLanguage = (
  project: Project,
  {
    language,
    catalog,
    forms,
    lock,
  }: { language: string; catalog: Entries; forms: Entries; lock: Lock },
): { findings: Finding[]; coverage: Coverage } => {
  const { syntax } = project;
  const isSource = language === project.source;

  const compare = createComparer(project, {
    language,
    catalog,
    // The forms of the source are compared with the text in the code.
    forms: isSource ? new Map<string, string>() : forms,
  });

  const coverage = { texts: lock.size, translated: 0, waiting: 0 };

  const findings = [...lock].flatMap(([id, locked]) => {
    const { text } = locked;
    const known = pickEntries(catalog, { id, text }, syntax);
    const open = listOpen({ id, text }, { known, language, syntax });
    const words = known.size === 0 ? null : joinWords(known);

    const find = (kind: Finding["kind"], said: string): Finding => ({
      kind,
      language,
      id,
      text,
      words,
      said,
    });

    // The code has the words of the source.
    if (words === null && isSource) {
      return [];
    }

    if (words === null) {
      return [find("missing", "is not translated")];
    }

    const found: Finding[] = [];

    if (open.length === 0) {
      coverage.translated += 1;
    } else {
      const forms = open.map(({ form }) => `${form}`);

      found.push(find("missing", `has no words for ${quoteAll(forms)}`));
    }

    if (isWaiting(locked, language, words)) {
      coverage.waiting += 1;
      found.push(find("old", "waits for somebody to look"));
    }

    return [
      ...found,
      ...compare({ id, text }, known).map(({ kind, said }) => find(kind, said)),
    ];
  });

  return { findings, coverage };
};
