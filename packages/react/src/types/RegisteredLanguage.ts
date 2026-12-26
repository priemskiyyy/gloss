import type { Language } from "@priemskiyyy/gloss";
import type { Registered } from "src/types/Registered";

/** What `useLanguage` gives. Without this name, the declarations of this package would take every word for one of your languages. */
export type RegisteredLanguage = Language<Registered["id"]>;
