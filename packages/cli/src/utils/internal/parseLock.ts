import type { Lock } from "src/types/Lock";
import type { LockedText } from "src/types/LockedText";
import { isRecord } from "src/utils/internal/isRecord";

const isText = (value: unknown) => typeof value === "string";

const isLocked = (value: unknown): value is LockedText => {
  if (!isRecord(value)) {
    return false;
  }

  const { text, note = "", at, review = {} } = value;

  return (
    isText(text) &&
    isText(note) &&
    Array.isArray(at) &&
    at.every(isText) &&
    isRecord(review) &&
    Object.values(review).every(isText)
  );
};

/** Reads what `gloss.lock.json` holds. */
export const parseLock = (file: unknown): Lock => {
  if (!isRecord(file)) {
    throw new Error("holds no object");
  }

  return new Map(
    Object.entries(file).map(([id, locked]) => {
      if (!isLocked(locked)) {
        throw new Error(`holds something else under "${id}"`);
      }

      return [id, locked];
    }),
  );
};
