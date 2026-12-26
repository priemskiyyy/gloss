import { config } from "@priemskiyyy/gloss-cli";
import { lingui } from "@priemskiyyy/gloss-lingui";

export default config({
  code: "src",
  catalogs: "src/languages",
  source: "en",
  adapter: () => lingui(),
});
