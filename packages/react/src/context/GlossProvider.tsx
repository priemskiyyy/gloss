import type { ReactNode } from "react";
import { app } from "src/hooks/app";
import type { GlossProviderProps } from "src/types/GlossProviderProps";

/**
 * Hands the words to the hooks. Load the first language before you render, and nobody sees it change.
 *
 * @example
 * await gloss.start();
 *
 * createRoot(root).render(
 *   <GlossProvider gloss={gloss}>
 *     <App />
 *   </GlossProvider>,
 * );
 */
export const GlossProvider: (props: GlossProviderProps) => ReactNode =
  app.GlossProvider;
