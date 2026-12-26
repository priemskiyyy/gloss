import { getDirection } from "src/utils/internal/getDirection";
import { expect, test } from "vitest";

test.each(["ar", "ar-EG", "he", "HE-IL", "fa", "ur", "ku-Arab", "az-Arab-IR"])(
  "%s runs from right to left",
  (id) => {
    expect(getDirection(id)).toBe("rtl");
  },
);

test.each(["en", "uk", "ku", "ar-Latn", "ur-Latn-PK", "zh-Hant", "pt-BR"])(
  "%s runs from left to right",
  (id) => {
    expect(getDirection(id)).toBe("ltr");
  },
);
