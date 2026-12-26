import type { Catalog } from "src/types/Catalog";

/** What a server sends under the name of a catalog, which no type can promise. */
export function mislabel(file: unknown): Catalog;

export function mislabel(file: unknown): unknown {
  return file;
}
