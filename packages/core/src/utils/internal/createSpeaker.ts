import type { AdapterSession } from "src/types/AdapterSession";
import type { Place } from "src/types/internal/Place";
import type { Spoken } from "src/types/internal/Spoken";
import type { Voice } from "src/types/internal/Voice";
import type { Message } from "src/types/Message";
import type { Pseudo } from "src/types/Pseudo";
import type { Syntax } from "src/types/Syntax";
import type { Values } from "src/types/Values";
import { createCache } from "src/utils/common/createCache";
import { GlossError } from "src/utils/GlossError";
import { createReader } from "src/utils/internal/createReader";
import { disguise } from "src/utils/internal/disguise";
import { joinNodes } from "src/utils/internal/joinNodes";
import { listNames } from "src/utils/internal/listNames";
import { parseWords } from "src/utils/internal/parseWords";
import { rescueWords } from "src/utils/internal/rescueWords";
import { sortValues } from "src/utils/internal/sortValues";

/** Says a text, and decides what is shown when that goes wrong: the translation, then the source, and never code. */
export const createSpeaker = ({
  source,
  syntax,
  session,
  has,
  pseudo,
  tell,
}: {
  source: string;
  syntax: Syntax;
  session: AdapterSession;
  has: (language: string, id: string) => boolean;
  pseudo: Pseudo | undefined;
  tell: (error: GlossError) => void;
}) => {
  const read = createReader({ session, marksAll: pseudo !== undefined });
  const listNeeded = createCache(listNames);

  return <Node>(
    message: Message,
    given: Values,
    { language, timeZone }: Place,
    voice: Voice<Node>,
  ): Node | string => {
    const { id, text } = message;
    const { tags, values, wrong } = sortValues<Node>(given, listNeeded(text));
    const known = new Set(tags.keys());

    const speak = (one: Message, inside: string) =>
      read(one, { values, tags: known, language: inside, timeZone });

    const tellBroken = (inside: string, reason: string, cause?: unknown) => {
      // Whoever went around the types heard of the value already.
      if (wrong.length > 0) {
        return;
      }

      tell(
        new GlossError({
          code: "text-broken",
          message: `the "${inside}" of "${text}" cannot be shown, as ${reason}. The source is shown.`,
          language: inside,
          text,
          cause,
        }),
      );
    };

    const sayText = (): Spoken => {
      try {
        // Under an id that no catalog has, the adapter takes the text itself.
        return speak({ id: `\u0000${id}`, text }, source);
      } catch (cause) {
        tellBroken(source, "the adapter refused it", cause);

        const place = { language: source, timeZone };

        const { nodes } = parseWords(
          rescueWords(text, values, { syntax, place }),
        );

        return { nodes, faults: [] };
      }
    };

    const sayTranslation = (inside: string, sayNext: () => Spoken): Spoken => {
      if (!has(inside, id)) {
        return sayNext();
      }

      try {
        const spoken = speak(message, inside);

        if (spoken.faults.length === 0) {
          return spoken;
        }

        const next = sayNext();

        // What the source shows too is meant to be there.
        const fault = spoken.faults.find((one) => !next.faults.includes(one));

        if (fault === undefined) {
          return spoken;
        }

        tellBroken(inside, fault);

        return next;
      } catch (cause) {
        tellBroken(inside, "the adapter refused it", cause);

        return sayNext();
      }
    };

    const saySource = () => sayTranslation(source, sayText);

    const tellWrong = (names: string[]) => {
      tell(
        new GlossError({
          code: "value-wrong",
          message: `"${text}" got nothing that can be shown for ${names.join(", ")}.`,
          language,
          text,
        }),
      );
    };

    if (wrong.length > 0) {
      tellWrong(wrong);
    }

    if (language !== source && !has(language, id)) {
      tell(
        new GlossError({
          code: "text-missing",
          message: `"${text}" is not translated to "${language}".`,
          language,
          text,
        }),
      );
    }

    const { nodes } =
      language === source ? saySource() : sayTranslation(language, saySource);

    return joinNodes(pseudo === undefined ? nodes : disguise(nodes, pseudo), {
      tags,
      voice,
      onWrong: (name) => {
        tellWrong([name]);
      },
    });
  };
};
