import { app } from "src/hooks/app";
import type { RegisteredWords } from "src/types/RegisteredWords";

/**
 * The words of the language that is shown. A component renders again only when that is another one.
 *
 * @example
 * const { t, format } = useGloss();
 *
 * return (
 *   <p>
 *     {t("Read the <link>terms</link>", {
 *       link: (words) => <a href="/terms">{words}</a>,
 *     })}
 *   </p>
 * );
 */
export const useGloss: () => RegisteredWords = app.useGloss;
