// `Sign` of the types has the same ones. The two last ones are the marks around a value.
const NONE = "\\s!\"#$%&'()*+,/:;<=>?@[\\\\\\]^`{|}~\\uFDD0\\uFDD1";

/** The names in a text, as pieces of a regular expression. */
export const names = {
  value: `[^${NONE}]+`,
  tag: `[^${NONE}.]+`,
};
