import ts from "typescript";

// react-i18next calls it so: `<Trans i18nKey="Cart.terms" defaults="Read the <b>terms</b>" />`.
const KEY = "i18nKey";

/** The components that get a key. Gloss has none, so nobody would hear that their texts are missing. */
export const listForeign = (code: string, file: string) => {
  if (!code.includes(KEY)) {
    return [];
  }

  const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true);
  const found: string[] = [];

  const visit = (node: ts.Node) => {
    if (ts.isJsxAttribute(node) && node.name.getText() === KEY) {
      const { tagName } = node.parent.parent;

      const { line } = source.getLineAndCharacterOfPosition(tagName.getStart());

      found.push(
        `${file}:${line + 1} gives a key to <${tagName.getText()}>, and Gloss reads only t(…). Write it as a t(…) whose tags are values`,
      );
    }

    ts.forEachChild(node, visit);
  };

  visit(source);

  return found;
};
