import { readFileSync } from "node:fs";
import path from "node:path";
import type { Call } from "src/types/Call";
import type { Project } from "src/types/Project";
import { listFiles } from "src/utils/internal/listFiles";
import { readCalls } from "src/utils/internal/readCalls";

/** Every `t(…)` in the code, file by file. The names are the same on every machine. */
export const readCode = ({
  code,
  hasKeys,
}: Project): { path: string; name: string; words: string; calls: Call[] }[] =>
  listFiles(code).map((file) => {
    const words = readFileSync(file, "utf8");
    const name = path.relative(code, file).replaceAll(path.sep, "/");

    return {
      path: file,
      name,
      words,
      calls: readCalls(words, { file: name, hasKeys }),
    };
  });
