/** Something slow that ends when the test says so. */
export const createGate = () => {
  let open = () => {};

  const wait = new Promise<void>((resolve) => {
    open = resolve;
  });

  return { wait, open: () => open() };
};
