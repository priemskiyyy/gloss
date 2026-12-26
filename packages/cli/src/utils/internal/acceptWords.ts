import type { Accepted } from "src/types/Accepted";
import type { Entries } from "src/types/Entries";
import type { Gap } from "src/types/Gap";
import type { Project } from "src/types/Project";
import { createComparer } from "src/utils/createComparer";
import { pickEntries } from "src/utils/internal/pickEntries";

type Answered = { gap: Gap; words: string };

/** Says every answer aloud. Gives back the words that are fine, by their texts, and the gaps that are still open, with what was wrong. */
export const acceptWords = (
  project: Project,
  {
    language,
    catalog,
    forms,
    gaps,
    answers,
  }: {
    language: string;
    catalog: Entries;
    forms: Entries;
    gaps: Gap[];
    answers: Entries;
  },
): { accepted: Accepted[]; open: Gap[] } => {
  const candidate = new Map([...catalog, ...answers]);

  const compare = createComparer(project, {
    language,
    catalog: candidate,
    forms,
  });

  const accepted: Accepted[] = [];

  const accept = ({ message }: Gap, group: Answered[]): Gap[] => {
    const known = pickEntries(candidate, message, project.syntax);

    const reasons = compare(message, known).flatMap(({ kind, said }) => {
      if (kind === "odd") {
        return [];
      }

      return [said];
    });

    if (reasons.length > 0) {
      return group.map(({ gap, words }) => ({
        ...gap,
        asked: { ...gap.asked, refused: { words, reasons } },
      }));
    }

    accepted.push({ message, words: known });

    return [];
  };

  const answered = gaps.flatMap((gap): Answered[] => {
    const words = answers.get(gap.asked.id);

    if (words === undefined) {
      return [];
    }

    return [{ gap, words }];
  });

  // The forms of a number are only right together.
  const groups = Map.groupBy(answered, ({ gap }) => gap.message.id);

  const open = [
    ...gaps.filter(({ asked }) => !answers.has(asked.id)),
    ...[...groups.values()].flatMap((group) =>
      group.slice(0, 1).flatMap(({ gap }) => accept(gap, group)),
    ),
  ];

  return { accepted, open };
};
