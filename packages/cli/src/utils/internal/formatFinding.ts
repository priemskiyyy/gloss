import type { Finding } from "src/types/Finding";

/** `uk  "Pay {sum}"  "Сплатити"  lost {sum}`. What may stay begins with "odd", as nobody has to do anything. */
export const formatFinding = (
  { kind, language, id, text, words, said }: Finding,
  { hasKeys }: { hasKeys: boolean },
) => {
  const parts: string[] = [];

  if (language !== null) {
    parts.push(language);
  }

  // Without keys, the id is the text and what it means there.
  if (hasKeys && id !== null) {
    parts.push(id);
  }

  for (const quoted of [hasKeys ? text : id, words]) {
    if (quoted !== null) {
      parts.push(JSON.stringify(quoted));
    }
  }

  return [...parts, kind === "odd" ? `odd: ${said}` : said].join("  ");
};
