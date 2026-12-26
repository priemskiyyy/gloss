const CODE = /[{}]|\$t\(|\[object |\bundefined\b|\bNaN\b/;

const listTexts = (values: { [name: string]: unknown }) =>
  Object.values(values)
    .flat()
    .flatMap((value) => {
      if (typeof value !== "string") {
        return [];
      }

      return [value];
    })
    // The longest first, as a short one may stand in it.
    .sort((one, other) => other.length - one.length);

/** Whether somebody sees code in these words. What the app put in may look as it likes. */
export const showsCode = (
  words: string,
  { values, tags }: { values: { [name: string]: unknown }; tags: Set<string> },
) => {
  const rest = listTexts(values).reduce(
    (left, text) => left.replaceAll(text, ""),
    words,
  );

  // An arrow is a word. In a text with tags, any other of these signs is what is left of one.
  return (
    CODE.test(rest) ||
    (tags.size > 0 && /[<>]/.test(rest.replaceAll(/[-=]>|<-(?!\d)/g, "")))
  );
};
