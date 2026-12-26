/** The first line of an error, as the rest of it is a drawing. */
export const getReason = (error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);

  return message.split("\n", 1).join("").replace(/:$/, "");
};
