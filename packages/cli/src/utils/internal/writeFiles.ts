import {
  existsSync,
  mkdirSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import type { FileChange } from "src/types/FileChange";
import { getReason } from "src/utils/internal/getReason";

/** Somebody may keep a file elsewhere, with a link to it, or may run it. */
const readTarget = (file: string) => {
  if (!existsSync(file)) {
    return { target: file, mode: undefined };
  }

  const target = realpathSync(file);

  return { target, mode: statSync(target).mode };
};

/** Writes all of these files or none. Half of them would lose which translations wait for a look, or the translations. */
export const writeFiles = (changes: FileChange[]) => {
  const written: { draft: string; target: string }[] = [];

  try {
    for (const { file, words } of changes) {
      const { target, mode } = readTarget(file);
      const draft = `${target}.${process.pid}.tmp`;

      mkdirSync(path.dirname(target), { recursive: true });
      writeFileSync(draft, words, { mode });
      written.push({ draft, target });
    }
  } catch (error) {
    for (const { draft } of written) {
      rmSync(draft);
    }

    throw new Error(`Nothing was written: ${getReason(error)}`, {
      cause: error,
    });
  }

  for (const { draft, target } of written) {
    renameSync(draft, target);
  }
};
