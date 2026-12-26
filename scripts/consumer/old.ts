import { createOld } from "./src/library.js";

/** From an app with keys, which has a config of its own. So it lies outside of the folder that `gloss` reads here. */
export const sayOld = async () => {
  const old = createOld();

  await old.language.set("de");

  return old.t("Cart.days", "{{count}} days", { count: 1 });
};
