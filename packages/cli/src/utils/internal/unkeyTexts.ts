import { createMessageId } from "@priemskiyyy/gloss/tools";
import type { Entries } from "src/types/Entries";
import type { Lock } from "src/types/Lock";
import type { Project } from "src/types/Project";
import type { Unkeyed } from "src/types/Unkeyed";
import { joinSenses } from "src/utils/internal/joinSenses";
import { nameSenses } from "src/utils/internal/nameSenses";
import { readSense } from "src/utils/internal/readSense";

/** Every text once, with the keys that it had. Texts that a language says in two ways stay two. */
export const unkeyTexts = (
  lock: Lock,
  options: { catalogs: Map<string, Entries>; syntax: Project["syntax"] },
): Unkeyed[] =>
  [...Map.groupBy(lock, ([, { text }]) => text)].flatMap(
    ([text, group]): Unkeyed[] => {
      const senses = joinSenses(
        group.map(([id]) => readSense({ id, text }, options)),
      );

      if (senses.length === 1) {
        const keys = group.map(([key]) => key);

        return [{ id: createMessageId(text), text, meaning: null, keys }];
      }

      return nameSenses(senses).map(({ keys, name }) => ({
        id: createMessageId(text, name),
        text,
        meaning: name,
        keys,
      }));
    },
  );
