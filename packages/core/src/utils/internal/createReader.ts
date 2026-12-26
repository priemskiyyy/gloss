import type { AdapterSession } from "src/types/AdapterSession";
import type { Place } from "src/types/internal/Place";
import type { Spoken } from "src/types/internal/Spoken";
import type { Message } from "src/types/Message";
import type { Values } from "src/types/Values";
import { isBlank } from "src/utils/common/isBlank";
import { listFaults } from "src/utils/internal/listFaults";
import { markValue } from "src/utils/internal/markValue";
import { parseWords } from "src/utils/internal/parseWords";
import { stripMarks } from "src/utils/internal/stripMarks";

const CODE = /[<>{}&]/;

/** An adapter may refuse a value with marks around it, where it wants a number or one of a few words. Then there are no words. */
const formatMarked = (format: (values: Values) => string, values: Values) => {
  try {
    return format(values);
  } catch {
    return "";
  }
};

/** Whether a value could be taken for code, by its own signs or by those around it: `Ada <{email}>` makes a tag of it. */
const looksLikeCode = (value: unknown, words: string) =>
  [value]
    .flat()
    .some(
      (one) =>
        typeof one === "string" &&
        (CODE.test(one) ||
          words.includes(`<${one}`) ||
          words.includes(`</${one}`)),
    );

/** Puts marks around a value. Those of a list go around each text in it, as the language joins them. */
const markAny = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map(markAny);
  }

  if (typeof value === "string") {
    return markValue(value);
  }

  return value;
};

/** Says a text, finds the tags and the values in it, and what nobody should see. It throws when the adapter does. */
export const createReader = ({
  session,
  marksAll,
}: {
  session: AdapterSession;
  /** Whether each value is found, or only those that look like code. That costs time, and only a pseudo language needs it. */
  marksAll: boolean;
}) => {
  const mark = (
    words: string,
    values: Values,
    format: (values: Values) => string,
  ) => {
    let marked = values;
    let best = words;

    for (const [name, value] of Object.entries(values)) {
      if (!marksAll && !looksLikeCode(value, words)) {
        continue;
      }

      const more = { ...marked, [name]: markAny(value) };
      const next = formatMarked(format, more);

      // A value that only chooses a form does not choose it any more with marks around it.
      if (stripMarks(next) === words) {
        marked = more;
        best = next;
      }
    }

    return best;
  };

  return (
    message: Message,
    {
      values,
      tags,
      language,
      timeZone,
    }: Place & {
      values: Values;
      /** The names of the tags that the app knows. */
      tags: Set<string>;
    },
  ): Spoken => {
    const format = (ready: Values) =>
      session.format(message, ready, language, { timeZone });

    const words = format(values);

    if (stripMarks(words) !== words) {
      throw new Error("It holds a sign that is not for texts");
    }

    if (!marksAll && !CODE.test(words) && !isBlank(words)) {
      return { nodes: [{ kind: "words", text: words }], faults: [] };
    }

    const parsed = parseWords(mark(words, values, format));

    return { nodes: parsed.nodes, faults: listFaults(parsed, tags) };
  };
};
