/** What a command reads and writes, so that a test can stand in for the process. */
export type Io = {
  /** Where the command runs. */
  folder: string;
  out: (text: string) => void;
  err: (text: string) => void;
  /** What the module at this path exports. */
  load: (path: string) => Promise<unknown>;
};
