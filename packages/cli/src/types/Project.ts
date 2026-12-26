import type { Adapter } from "@priemskiyyy/gloss";
import type { Model } from "src/types/Model";

/** What `gloss.config.ts` says, with whole paths. */
export type Project = {
  code: string;
  catalogs: string;
  source: string;
  adapter: () => Adapter;
  syntax: Adapter["syntax"];
  hasKeys: boolean;
  model: Model | undefined;
  batch: number;
};
