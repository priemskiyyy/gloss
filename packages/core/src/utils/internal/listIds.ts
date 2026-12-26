/** Every language once, the source first. The compiler takes the keys of an object for any strings, so this signature says which ones they are. */
export function listIds<TSource extends string, TLanguages extends object>(
  source: TSource,
  languages: TLanguages,
): (TSource | (keyof TLanguages & string))[];

export function listIds(source: string, languages: object): string[] {
  return Array.from(new Set([source, ...Object.keys(languages)]));
}
