/**
 * What went wrong:
 *
 * - `text-missing`: nobody translated it yet, so the source is shown.
 * - `text-broken`: the translation cannot be shown, so the source is.
 * - `value-wrong`: a value was not there or was no text, so the text is shown without it. The types refuse this, so somebody went around them.
 * - `load-failed`: the file of a language did not come, or holds no texts.
 * - `storage-failed`: the choice could not be read or kept, or a detector failed.
 * - `device-lacks`: a part of `Intl` is missing, which happens on phones.
 * - `one-language`: a page of a server cannot be switched.
 * - `unknown-language`: this is no language, or none of yours.
 */
export type GlossErrorCode =
  | "text-missing"
  | "text-broken"
  | "value-wrong"
  | "load-failed"
  | "storage-failed"
  | "device-lacks"
  | "one-language"
  | "unknown-language";
