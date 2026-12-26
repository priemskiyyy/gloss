import type { Project } from "src/types/Project";
import { readShape } from "src/utils/internal/readShape";

/** Whether i18next chooses the words of this text by a number, so that a language keeps several of them. */
export const hasCount = (text: string, syntax: Project["syntax"]) =>
  syntax === "i18next" && readShape(text, syntax).values.has("count");
