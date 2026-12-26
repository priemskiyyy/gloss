import type { Catalog } from "src/types/Catalog";

export type MockFile = {
  /** Goes into `languages`, where a loader stands otherwise. */
  load: () => Promise<Catalog>;
  /** The file is there. Ends when Gloss has taken it. */
  arrive: () => Promise<void>;
  /** The file does not come. Gloss may ask for it again. */
  fail: (error?: unknown) => Promise<void>;
  /** How often somebody asked for it. */
  asked: number;
};
