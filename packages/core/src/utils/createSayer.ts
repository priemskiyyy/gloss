import type { Adapter } from "src/types/Adapter";
import type { Catalog } from "src/types/Catalog";
import type { GlossErrorCode } from "src/types/GlossErrorCode";
import type { Message } from "src/types/Message";
import type { Shown } from "src/types/tools/Shown";
import type { Values } from "src/types/Values";
import type { GlossError } from "src/utils/GlossError";
import { asText } from "src/utils/internal/asText";
import { createCatalogs } from "src/utils/internal/createCatalogs";
import { createSpeaker } from "src/utils/internal/createSpeaker";

/**
 * Says the texts of a language exactly as an app does, with the source where a translation cannot be shown. For tools that know their texts only while they run, as the `t` of an app wants them written down.
 *
 * @example
 * const say = await createSayer({ adapter: lingui(), source: "en", language: "uk", catalogs: { uk } });
 *
 * say({ id: "Pay {sum}", text: "Pay {sum}" }, { sum: "5 €" });
 */
export const createSayer = async ({
  adapter,
  source,
  language,
  catalogs,
}: {
  adapter: Adapter;
  source: string;
  language: string;
  catalogs: { [language: string]: Catalog };
}) => {
  const session = adapter.open({ source });
  const { syntax } = adapter;

  let told: GlossErrorCode[] = [];

  const tell = ({ code }: GlossError) => {
    told.push(code);
  };

  const { load, has } = createCatalogs({
    source,
    languages: catalogs,
    session,
    syntax,
    tell,
    onArrive: () => {},
  });

  const speak = createSpeaker({
    source,
    syntax,
    session,
    has,
    pseudo: undefined,
    tell,
  });

  const error = await load(language);

  if (error !== null) {
    throw error;
  }

  return (message: Message, values: Values): Shown => {
    told = [];

    const words = speak(
      message,
      values,
      { language, timeZone: undefined },
      asText,
    );

    return { words, told };
  };
};
