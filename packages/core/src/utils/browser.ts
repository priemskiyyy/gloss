import type { Detector } from "src/types/Detector";

/** What the browser is set to. Nothing on a server, where the header says it: `gloss.match(header)`. */
export const browser = (): Detector => () => {
  if (typeof navigator === "undefined") {
    return null;
  }

  return navigator.languages;
};
