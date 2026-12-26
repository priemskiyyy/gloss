import type { Names } from "src/types/Names";
import { isRecord } from "src/utils/internal/isRecord";

/** Reads what `languages.json` holds. What is no name is made again. */
export const parseNames = (file: unknown): Names =>
  new Map(
    Object.entries(isRecord(file) ? file : {}).flatMap(
      ([language, names]): [string, { [name: string]: unknown }][] => {
        if (!isRecord(names)) {
          return [];
        }

        return [[language, names]];
      },
    ),
  );
