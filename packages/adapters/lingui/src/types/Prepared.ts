import type { CompiledMessage } from "@lingui/message-utils/compileMessage";
import type { Demand } from "src/types/Demand";

/** A text that was read once and is ready for every value. */
export type Prepared = { tokens: CompiledMessage; demands: Demand[] };
