import type { Demand } from "src/types/Demand";

export const isMoment = ({ kind }: Demand) =>
  kind === "date" || kind === "time";
