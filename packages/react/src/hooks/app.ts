import type { Registered } from "src/types/Registered";
import { createHooks } from "src/utils/createHooks";

/** What an app uses, over the Gloss that it registered. */
export const app = createHooks<Registered>(
  "a <GlossProvider>. Put one around the app, and around what a test renders.",
);
