import type { Detector } from "src/types/Detector";

/** What the address says, for a link in an email: `https://example.com/?language=uk`. */
export const address =
  (name = "language"): Detector =>
  () => {
    if (typeof location === "undefined") {
      return null;
    }

    return new URLSearchParams(location.search).get(name);
  };
