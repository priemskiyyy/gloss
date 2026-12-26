/** Sorts names in the same way on every machine, whatever language it speaks. No name is there twice. */
export const compareNames = (one: string, other: string) => {
  if (one < other) {
    return -1;
  }

  return 1;
};
