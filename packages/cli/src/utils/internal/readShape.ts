import type { Project } from "src/types/Project";
import type { Shape } from "src/types/Shape";
import { readI18nextShape } from "src/utils/internal/readI18nextShape";
import { readIcuShape } from "src/utils/internal/readIcuShape";

const READERS: {
  [Syntax in Project["syntax"]]: (text: string) => Shape;
} = {
  icu: readIcuShape,
  i18next: readI18nextShape,
};

/** What a text needs, and which forms it has. It reads, and judges nothing. It throws when the text is broken. */
export const readShape = (text: string, syntax: Project["syntax"]) =>
  READERS[syntax](text);
