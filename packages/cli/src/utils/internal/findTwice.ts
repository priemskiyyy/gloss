import ts from "typescript";

/** A name that stands twice in the same object of a JSON file, as a merge leaves it. `JSON.parse` takes the last one and says nothing, and that may be the empty one. */
export const findTwice = (words: string) => {
  const twice: string[] = [];

  const visit = (node: ts.Node) => {
    const names = new Set<string>();

    ts.forEachChild(node, (child) => {
      if (ts.isPropertyAssignment(child) && ts.isStringLiteral(child.name)) {
        const { text } = child.name;

        if (names.has(text)) {
          twice.push(text);
        }

        names.add(text);
      }

      visit(child);
    });
  };

  visit(ts.parseJsonText("file.json", words));

  return twice[0];
};
