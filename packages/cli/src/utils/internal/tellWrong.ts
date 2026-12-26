import type { Remark } from "src/types/Remark";

/** A remark about what somebody has to repair. */
export const tellWrong = (said: string): Remark => ({ kind: "wrong", said });
