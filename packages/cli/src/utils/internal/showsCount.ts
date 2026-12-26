import type { Said } from "src/types/Said";
import { showsNumber } from "src/utils/internal/showsNumber";

/** Whether people see the number that a trial is about. */
export const showsCount = (said: Said) => showsNumber(said, said.trial.count);
