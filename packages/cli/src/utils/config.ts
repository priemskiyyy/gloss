import type { Config } from "src/types/Config";

/**
 * Says what `gloss` works on. It stands in `gloss.config.ts`, next to your `package.json`.
 *
 * @example
 * export default config({
 *   code: "src",
 *   catalogs: "src/languages",
 *   source: "en",
 *   adapter: () => lingui(),
 * });
 */
export const config = (project: Config) => project;
