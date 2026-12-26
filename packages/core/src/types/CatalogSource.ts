import type { Catalog } from "src/types/Catalog";

type File = Catalog | { default: Catalog };

/** A catalog that is there already, or a function that brings one: `() => import("./languages/uk.json")`. */
export type CatalogSource = Catalog | (() => File | Promise<File>);
