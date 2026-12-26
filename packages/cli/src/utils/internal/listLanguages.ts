import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import type { Project } from "src/types/Project";
import { compareNames } from "src/utils/internal/compareNames";

const FILE = /^([a-z]{2,3}(?:-[a-z\d]+)*)\.json$/i;
// Android and Java write `pt_BR`, and no browser knows that.
const WRONG = /^[a-z]{2,3}(?:_[a-z\d]+)+\.json$/i;

/** The languages that have a file, without the source. It throws for a file that is meant as one and that nobody would read. */
export const listLanguages = ({ catalogs, source }: Project) => {
  if (!existsSync(catalogs)) {
    return [];
  }

  const names = readdirSync(catalogs);
  const wrong = names.find((name) => WRONG.test(name));

  if (wrong !== undefined) {
    throw new Error(
      `Nobody reads ${path.join(catalogs, wrong)}. Call it ${wrong.replaceAll("_", "-")}.`,
    );
  }

  return names
    .flatMap((name) => FILE.exec(name)?.[1] ?? [])
    .filter((language) => language !== source)
    .sort(compareNames);
};
