import type { Adapter } from "src/types/Adapter";
import type { Catalog } from "src/types/Catalog";
import type { Asked } from "src/types/mock/Asked";

export type MockAdapter = {
  adapter: Adapter<"icu", Map<string, Catalog>>;
  /** Everything that was asked so far, the first first. */
  asked: Asked[];
  /** From now on every translation of this id is broken. The text in the code is not. */
  break: (id: string) => void;
};
