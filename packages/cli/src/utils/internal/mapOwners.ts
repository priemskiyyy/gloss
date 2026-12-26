import type { Project } from "src/types/Project";
import { listEntries } from "src/utils/internal/listEntries";

/** To which text each entry of a file belongs, as i18next has several for one. */
export const mapOwners = (
  texts: Map<string, { text: string }>,
  syntax: Project["syntax"],
) =>
  new Map(
    [...texts].flatMap(([id, { text }]) =>
      listEntries({ id, text }, syntax).map((entry): [string, string] => [
        entry,
        id,
      ]),
    ),
  );
