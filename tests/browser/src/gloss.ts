import {
  browser,
  cookie,
  fetched,
  Gloss,
  type GlossError,
} from "@priemskiyyy/gloss";
import { lingui } from "@priemskiyyy/gloss-lingui";

export const createGloss = () => {
  const errors: GlossError[] = [];

  const gloss = new Gloss({
    source: "en",
    adapter: lingui(),
    languages: {
      uk: () => import("src/languages/uk.json"),
      de: () => import("src/languages/de.json"),
      ar: () => import("src/languages/ar.json"),
      // It exists on nobody's disk, as a file that was forgotten in a release.
      fr: fetched("/languages/fr.json"),
    },
    detect: browser(),
    storage: cookie(),
    onError: (error) => {
      errors.push(error);
    },
  });

  return { gloss, errors };
};

declare module "@priemskiyyy/gloss-react" {
  interface Register {
    gloss: ReturnType<typeof createGloss>["gloss"];
  }
}
