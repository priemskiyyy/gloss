/** What each language is called in each language. `gloss extract` writes it, because phones cannot say it: `names.uk.en` is "Ukrainian". */
export type Names = { [language: string]: { [inside: string]: string } };
