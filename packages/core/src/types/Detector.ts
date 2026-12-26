import type { Wanted } from "src/types/Wanted";

/**
 * Says which language somebody would like to read. `browser`, `phone` and `address` are three, and any function of yours fits.
 *
 * @example
 * const account: Detector = async () => (await getUser()).language;
 */
export type Detector = () => Wanted | Promise<Wanted>;
