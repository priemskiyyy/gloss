/** What somebody typed behind `gloss`. */
export type Command =
  /** `isPruning` says that translations may go that nobody asks for. */
  | { type: "extract"; isPruning: boolean }
  /** Without a language it is about all of them. */
  | { type: "check"; languages: string[] }
  | { type: "add"; languages: string[] }
  /** Without a language it is about all of them. */
  | { type: "translate"; languages: string[] }
  /** Without a text it is about all that wait. */
  | { type: "approve"; language: string; texts: string[] }
  | { type: "keyless" }
  /** Without a language it is about all of them. */
  | { type: "stress"; languages: string[]; times: number; seed: string };
