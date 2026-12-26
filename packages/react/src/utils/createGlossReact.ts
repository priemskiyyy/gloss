import type { GlossReact } from "src/types/GlossReact";
import type { KindOf } from "src/types/KindOf";
import type { KnownKind } from "src/types/KnownKind";
import { createHooks } from "src/utils/createHooks";

/**
 * A provider and hooks for a library. The ones of an app read the words of the app, and there is only one `Register`.
 *
 * @example
 * export const { GlossProvider, useGloss, useLanguage } =
 *   createGlossReact<ReturnType<typeof openGloss>>();
 */
export const createGlossReact = <TGloss>(): GlossReact<TGloss> =>
  createHooks<KnownKind<KindOf<TGloss>>>(
    "its <GlossProvider>, the one that createGlossReact made with it.",
  );
