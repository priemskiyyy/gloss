import type { Adapter } from "src/types/Adapter";
import type { AdapterWriting } from "src/types/testing/AdapterWriting";

export type AdapterFixture = {
  name: string;
  /** A new adapter each time. */
  create: () => Adapter;
  write: AdapterWriting;
};
