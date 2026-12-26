/** Under which id a catalog holds a text: the text itself, or `Open [verb]` for one of its meanings. */
export const createMessageId = (text: string, meaning?: string) => {
  if (meaning === undefined) {
    return text;
  }

  return `${text} [${meaning}]`;
};
