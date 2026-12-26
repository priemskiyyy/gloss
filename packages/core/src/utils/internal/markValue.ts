import { marks } from "src/utils/internal/marks";

export const markValue = (value: string) =>
  `${marks.begin}${value}${marks.end}`;
