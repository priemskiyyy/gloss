import type { Registered } from "src/types/Registered";
import type { SourceOf } from "src/types/SourceOf";

/** What the provider of the app hands down. */
export type RegisteredSource = SourceOf<Registered>;
