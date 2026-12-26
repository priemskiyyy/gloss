import type { KnownKind } from "src/types/KnownKind";
import type { Register } from "src/types/Register";
import type { RegisteredIn } from "src/types/RegisteredIn";

/** The Gloss of the app, as the hooks see it. */
export type Registered = KnownKind<RegisteredIn<Register>>;
