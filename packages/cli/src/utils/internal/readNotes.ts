const NOTE =
  /\/\/[ \t]*translators?:([^\n]*(?:\n[ \t]*\/\/[^\n]*)*)|\/\*[\s*]*translators?:([\s\S]*?)\*\//gi;

const tidy = (note: string) =>
  note
    .replaceAll(/^[ \t]*(?:\/\/|\*)/gm, " ")
    .replaceAll(/\s+/g, " ")
    .trim();

/** What `// Translators: …` says, by the line on which it ends. */
export const readNotes = (code: string) =>
  new Map(
    [...code.matchAll(NOTE)].map((match) => {
      const [whole, lines, block = ""] = match;
      const before = code.slice(0, match.index + whole.length);

      return [before.split("\n").length, tidy(lines ?? block)];
    }),
  );
