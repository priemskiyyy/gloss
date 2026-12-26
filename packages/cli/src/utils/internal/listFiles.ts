import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { compareNames } from "src/utils/internal/compareNames";

const SOURCE = /\.[cm]?[jt]sx?$/;

const UNSHIPPED =
  /\.(?:test|spec|e2e|contracts|fixture|stories|d)\.[cm]?[jt]sx?$/;

const NEVER = ["node_modules", "__tests__", "__mocks__"];
const OUTPUT = ["dist", "build", "coverage", "out"];

/** The files with code in a folder and below, always in the same order. Tests are left out, and what a build has made: a `dist` next to a `package.json`. */
export const listFiles = (folder: string): string[] => {
  const hasOutput = existsSync(path.join(folder, "package.json"));

  return readdirSync(folder, { withFileTypes: true })
    .toSorted((one, other) => compareNames(one.name, other.name))
    .flatMap((entry) => {
      const { name } = entry;
      const file = path.join(folder, name);

      if (SOURCE.test(name) && !UNSHIPPED.test(name) && entry.isFile()) {
        return [file];
      }

      if (
        !entry.isDirectory() ||
        name.startsWith(".") ||
        NEVER.includes(name) ||
        (hasOutput && OUTPUT.includes(name))
      ) {
        return [];
      }

      return listFiles(file);
    });
};
