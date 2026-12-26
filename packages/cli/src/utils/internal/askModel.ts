import type { Entries } from "src/types/Entries";
import type { Model } from "src/types/Model";
import type { Task } from "src/types/Task";
import { isRecord } from "src/utils/internal/isRecord";

/** Asks for words, and keeps those that somebody asked for. A model may answer anything. */
export const askModel = async (model: Model, task: Task): Promise<Entries> => {
  const answer: unknown = await model(task);

  if (!isRecord(answer)) {
    throw new Error("it gave no object with the words back.");
  }

  return new Map(
    task.texts.flatMap(({ id }): [string, string][] => {
      const words = Object.hasOwn(answer, id) ? answer[id] : undefined;

      if (typeof words !== "string" || words.trim() === "") {
        return [];
      }

      return [[id, words]];
    }),
  );
};
