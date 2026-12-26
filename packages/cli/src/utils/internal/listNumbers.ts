// Each of them has a form of its own in some language: 21 in Ukrainian, 11 in Arabic, 1.5 in Polish.
const NUMBERS = [0, 1, 2, 3, 5, 11, 21, 22, 100, 1.5];
const MOST = 200;

/** The numbers to try in a language: the first two of each form are among them, as `one` stands for 1 and 101 in Slovenian. */
export const listNumbers = (language: string) => {
  const rules = new Intl.PluralRules(language);

  const byForm = Map.groupBy(Array(MOST).keys(), (number) =>
    rules.select(number),
  );

  return [
    ...new Set([
      ...NUMBERS,
      ...[...byForm.values()].flatMap((numbers) => numbers.slice(0, 2)),
    ]),
  ];
};
