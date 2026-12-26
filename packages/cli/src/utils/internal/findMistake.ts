import ts from "typescript";

// Its types do not mention the list, and this package names its TypeScript exactly.
const hasMistakes = (
  source: ts.SourceFile,
): source is ts.SourceFile & {
  parseDiagnostics: ts.DiagnosticWithLocation[];
} => "parseDiagnostics" in source && Array.isArray(source.parseDiagnostics);

/** The first mistake that the parser met, or `undefined`. */
export const findMistake = (source: ts.SourceFile) => {
  const [mistake] = hasMistakes(source) ? source.parseDiagnostics : [];

  if (mistake === undefined) {
    return undefined;
  }

  return {
    position: mistake.start,
    said: ts.flattenDiagnosticMessageText(mistake.messageText, " "),
  };
};
