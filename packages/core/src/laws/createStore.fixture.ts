/** A store like `localStorage`, with something in it already. */
export const createStore = (first: string | null = null) => {
  let value = first;

  return {
    getItem: () => value,
    setItem: (_: string, next: string) => {
      value = next;
    },
    read: () => value,
  };
};
