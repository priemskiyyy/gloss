import type { Language } from "src/types/Language";

type InEveryLanguage<Id extends string, Page> = {
  language: Language<Id>;
  in: (id: Id) => Promise<Page>;
};

/**
 * One page for each language, for the same test in all of them.
 *
 * @example
 * for (const page of await every(gloss)) {
 *   test(`the cart in ${page.language.id}`, () => {
 *     render(<GlossProvider gloss={page}><Cart /></GlossProvider>);
 *   });
 * }
 */
export const every = <Id extends string, Page>(
  gloss: InEveryLanguage<Id, Page>,
) => Promise.all(gloss.language.all.map(({ id }) => gloss.in(id)));
