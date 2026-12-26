// The order counts. `lacking` looks before the polyfills fill the gaps, and Gloss needs them when it is made.
import { lacking } from "src/utils/lacking";
import "src/polyfills";
import { registerRootComponent } from "expo";
import { App } from "src/App";
import { gloss, record } from "src/gloss";

const start = async () => {
  record.add(`this phone lacks ${lacking.join(", ") || "nothing"}`);

  await gloss.start();
  record.add(`started in "${gloss.language.id}"`);
};

start().catch(record.addError);

registerRootComponent(App);
