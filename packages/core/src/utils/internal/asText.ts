import type { Voice } from "src/types/internal/Voice";

/** Words that go into a string. */
export const asText: Voice<string> = {
  join: (parts) => parts.join(""),
  // The types allow only a string. A `t` of React that was handed on as a plain one gives elements.
  canShow: (result) => typeof result === "string",
};
