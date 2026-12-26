import type { Detector } from "src/types/Detector";

/**
 * What the phone is set to. `getLocales` comes from expo-localization or react-native-localize.
 *
 * @example
 * detect: phone(getLocales),
 */
export const phone =
  (getLocales: () => { languageTag: string }[]): Detector =>
  () =>
    getLocales().map(({ languageTag }) => languageTag);
