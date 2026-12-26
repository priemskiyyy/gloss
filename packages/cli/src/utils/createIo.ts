import { pathToFileURL } from "node:url";
import type { Io } from "src/types/Io";

/** The output of this process, and the modules as Node loads them. */
export const createIo = (folder: string): Io => ({
  folder,
  out: (text) => {
    process.stdout.write(`${text}\n`);
  },
  err: (text) => {
    process.stderr.write(`${text}\n`);
  },
  load: async (path) => {
    const loaded: unknown = await import(pathToFileURL(path).href);

    return loaded;
  },
});
