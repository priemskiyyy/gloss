import { config } from "@priemskiyyy/gloss-cli";
import { lingui } from "@priemskiyyy/gloss-lingui";
// Without its ending, as a bundler allows it.
import { model } from "./model";

export default config({
  code: "src",
  catalogs: "src/languages",
  source: "en",
  adapter: () => lingui(),
  model,
});
