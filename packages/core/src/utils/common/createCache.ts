/** Remembers what was made for the same options. Making a formatter is slow on phones, so each is made once. */
export const createCache = <Options, Made>(
  create: (options: Options) => Made,
) => {
  const known = new Map<string, Made>();

  return (options: Options) => {
    const name = JSON.stringify(options ?? null);
    const before = known.get(name);

    if (before !== undefined) {
      return before;
    }

    const made = create(options);

    known.set(name, made);

    return made;
  };
};
