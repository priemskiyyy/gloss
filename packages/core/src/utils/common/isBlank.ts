// The space without a width, the hyphen that only shows at the end of a line, and the marks of a direction. `trim` leaves them where they are.
const BLANK = /^[\s\u00AD\u200B-\u200F\u2060]*$/;

/** Whether people see nothing where these words stand. */
export const isBlank = (words: string) => BLANK.test(words);
