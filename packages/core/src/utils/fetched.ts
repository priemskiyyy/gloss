import { readCatalog } from "src/utils/internal/readCatalog";

/**
 * A file that a browser asks for again after the network was away. After a failed `import()`, Firefox and Safari never do.
 *
 * @example
 * languages: { uk: fetched(new URL("./languages/uk.json", import.meta.url)) },
 */
export const fetched = (file: string | URL) => async () => {
  const answer = await fetch(file);

  // A server that is broken answers with words of its own, often as JSON.
  if (!answer.ok) {
    throw new Error(`${file.toString()} answered with ${answer.status}.`);
  }

  const texts: unknown = await answer.json();

  return readCatalog(texts);
};
