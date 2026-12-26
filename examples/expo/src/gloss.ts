import { Gloss, phone, type Pseudo } from "@priemskiyyy/gloss";
import { lingui } from "@priemskiyyy/gloss-lingui";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getLocales } from "expo-localization";
import names from "src/languages/languages.json";
import { broken } from "src/utils/broken";
import { createRecord } from "src/utils/createRecord";

export const record = createRecord();

const createGloss = (pseudo?: Pseudo) =>
  new Gloss({
    source: "en",
    adapter: lingui(),
    languages: {
      uk: () => import("src/languages/uk.json"),
      ar: () => import("src/languages/ar.json"),
      // As in an app that gets its texts from a server, so flight mode has something to break.
      de: async () => {
        await fetch("https://example.com", { cache: "no-store" });

        return import("src/languages/de.json");
      },
      fr: broken,
    },
    storage: AsyncStorage,
    detect: phone(getLocales),
    names,
    ...(pseudo === undefined ? {} : { pseudo }),
    onError: ({ code, language, message }) => {
      record.add(`${code} ${language ?? ""} ${message}`);
    },
  });

export const gloss = createGloss();

export const pseudos = {
  long: createGloss("long"),
  mirrored: createGloss("mirrored"),
};

declare module "@priemskiyyy/gloss-react" {
  interface Register {
    gloss: typeof gloss;
  }
}
