/** What a language is called inside of another one: `nameLanguage("uk", "en")` is "Ukrainian". It needs `Intl.DisplayNames`, which phones do not have. */
export const nameLanguage = (id: string, inside: string) => {
  const name = new Intl.DisplayNames([inside], {
    type: "language",
    languageDisplay: "standard",
    fallback: "none",
  }).of(id);

  if (name === undefined) {
    return id;
  }

  // Many languages write their name small, and it stands alone here.
  return name.charAt(0).toLocaleUpperCase(inside) + name.slice(1);
};
