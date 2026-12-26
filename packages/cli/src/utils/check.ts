import type { Coverage } from "src/types/Coverage";
import type { Finding } from "src/types/Finding";
import type { Project } from "src/types/Project";
import type { Report } from "src/types/Report";
import { checkCode } from "src/utils/internal/checkCode";
import { checkLanguage } from "src/utils/internal/checkLanguage";
import { collectTexts } from "src/utils/internal/collectTexts";
import { createFiles } from "src/utils/internal/createFiles";
import { formatCount } from "src/utils/internal/formatCount";
import { formatFinding } from "src/utils/internal/formatFinding";
import { requireLanguages } from "src/utils/internal/requireLanguages";

const formatCoverage = (
  language: string,
  { texts, translated, waiting }: Coverage,
) => {
  const line = `${language}  ${translated.toLocaleString("en")} of ${formatCount(texts, "text")}`;

  if (waiting === 0) {
    return line;
  }

  return `${line}, ${waiting.toLocaleString("en")} of them wait for a look`;
};

const conclude = (toDo: number, odd: number) => {
  if (toDo > 0) {
    return `${formatCount(toDo, "thing")} to do.`;
  }

  if (odd > 0) {
    return `Nothing is wrong, and ${formatCount(odd, "thing looks", "things look")} odd.`;
  }

  return "All texts are fine.";
};

/** Says every translation aloud, and tells what is missing, old, wrong or odd. It writes nothing. */
export const check = (project: Project, languages: string[]): Report => {
  const { source, hasKeys } = project;
  const files = createFiles(project);
  const lock = files.readLock();
  const catalogs = files.readCatalogs();
  const forms = catalogs.get(source) ?? new Map<string, string>();
  const { texts, problems } = collectTexts(project);
  const findings: Finding[] = [];
  const coverage = new Map<string, Coverage>();

  findings.push(...checkCode(project, { texts, problems, lock, forms }));

  for (const [language, catalog] of requireLanguages(catalogs, languages)) {
    const one = checkLanguage(project, { language, catalog, forms, lock });

    findings.push(...one.findings);

    if (language !== source) {
      coverage.set(language, one.coverage);
    }
  }

  const count = findings.filter(({ kind }) => kind !== "odd").length;

  return {
    isFine: count === 0,
    json: { findings, languages: Object.fromEntries(coverage) },
    lines: [
      ...findings.map((finding) => formatFinding(finding, { hasKeys })),
      ...[...coverage].map(([language, one]) => formatCoverage(language, one)),
      conclude(count, findings.length - count),
    ],
  };
};
