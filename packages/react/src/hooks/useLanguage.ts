import { app } from "src/hooks/app";
import type { RegisteredLanguage } from "src/types/RegisteredLanguage";

/**
 * The language, for the settings: its names, all others, and whether another one is on its way.
 *
 * @example
 * const { id, all, status, set } = useLanguage();
 */
export const useLanguage: () => RegisteredLanguage = app.useLanguage;
