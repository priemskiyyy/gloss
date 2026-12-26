import { getReason } from "src/utils/internal/getReason";

/** Gives what this makes, or why it is broken. */
export const attempt = <Value>(
  make: () => Value,
): { isBroken: false; value: Value } | { isBroken: true; reason: string } => {
  try {
    return { isBroken: false, value: make() };
  } catch (error) {
    return { isBroken: true, reason: `is broken: ${getReason(error)}` };
  }
};
