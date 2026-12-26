import type { GlossErrorCode } from "src/types/GlossErrorCode";

/**
 * What went wrong, and where. It holds no value, so nothing personal.
 *
 * @example
 * onError: ({ code, language, text }) => logger.warn(code, { language, text }),
 */
export class GlossError extends Error {
  override name = "GlossError";
  code: GlossErrorCode;
  /** The language it is about, or `null`. */
  language: string | null;
  /** The text of the code it is about, or `null`. */
  text: string | null;

  constructor({
    code,
    message,
    language = null,
    text = null,
    cause,
  }: {
    code: GlossErrorCode;
    message: string;
    language?: string | null;
    text?: string | null;
    cause?: unknown;
  }) {
    super(`Gloss: ${message}`, { cause });
    this.code = code;
    this.language = language;
    this.text = text;
  }
}
