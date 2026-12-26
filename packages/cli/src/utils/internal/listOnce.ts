import type { Remark } from "src/types/Remark";

/** Leaves out what was said already. */
export const listOnce = (remarks: Remark[]) =>
  remarks.filter(
    ({ said }, index) =>
      remarks.findIndex((remark) => remark.said === said) === index,
  );
