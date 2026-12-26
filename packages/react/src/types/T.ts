import type { Translate } from "@priemskiyyy/gloss";
import type { ReactNode } from "react";
import type { Registered } from "src/types/Registered";

/**
 * The `t` of `useGloss`, for a function that takes it.
 *
 * @example
 * const formatRole = (role: Role, t: T) =>
 *   match(role)
 *     .with("OWNER", () => t("Owner"))
 *     .with("MEMBER", () => t("Member"))
 *     .exhaustive();
 */
export type T = Translate<Registered["syntax"], Registered["keys"], ReactNode>;
