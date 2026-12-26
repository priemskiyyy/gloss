import type { Command } from "src/types/Command";

/** A command, and how it should run. */
export type Order =
  | { type: "help" }
  | { type: "run"; command: Command; file: string; isJson: boolean };
