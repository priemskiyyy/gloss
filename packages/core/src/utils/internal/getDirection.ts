import type { Direction } from "src/types/Direction";

const LANGUAGES = new Set(
  "ar arc ckb dv fa glk he iw ks lrc mzn nqo ps sd sdh syr ug ur yi".split(" "),
);

const SCRIPTS = new Set(
  "adlm arab hebr mand nkoo rohg samr syrc thaa".split(" "),
);

/** Where a line of this language begins. The script wins, as Kurdish and Azerbaijani have two. */
export const getDirection = (id: string): Direction => {
  const [base = "", ...parts] = id.toLowerCase().split("-");
  const script = parts.find((part) => /^[a-z]{4}$/.test(part));

  if (script === undefined ? LANGUAGES.has(base) : SCRIPTS.has(script)) {
    return "rtl";
  }

  return "ltr";
};
