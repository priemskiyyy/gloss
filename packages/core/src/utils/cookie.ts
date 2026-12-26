import type { KeyValueStoreLike } from "src/types/KeyValueStoreLike";

const YEAR = 31_536_000;

/**
 * Keeps the choice where a server reads it too, so that the first page is in the right language already.
 *
 * @example
 * storage: cookie(),
 */
export const cookie = (): KeyValueStoreLike => ({
  getItem: (name) => {
    // The server reads the header, and hands it to `match`.
    if (typeof document === "undefined") {
      return null;
    }

    const found = document.cookie
      .split("; ")
      .find((one) => one.startsWith(`${name}=`));

    return found?.slice(name.length + 1);
  },
  setItem: (name, value) => {
    document.cookie = `${name}=${value}; path=/; max-age=${YEAR}; samesite=lax`;
  },
});
