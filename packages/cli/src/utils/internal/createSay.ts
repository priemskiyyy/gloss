import type { Message } from "@priemskiyyy/gloss";
import { createExaminer } from "@priemskiyyy/gloss/tools";
import type { Entries } from "src/types/Entries";
import type { Project } from "src/types/Project";
import type { Said } from "src/types/Said";
import type { Shape } from "src/types/Shape";
import type { Trial } from "src/types/Trial";

/** Says texts aloud as an app would. */
export const createSay = (
  { adapter, source }: Project,
  language: string,
  catalog: Entries,
) => {
  const examine = createExaminer({
    adapter: adapter(),
    source,
    language,
    catalog: Object.fromEntries(catalog),
  });

  return (message: Message, { tags }: Shape, trial: Trial): Said => {
    const { values } = trial;

    return {
      trial,
      language,
      ...examine(message, { values, tags: [...tags] }),
    };
  };
};
