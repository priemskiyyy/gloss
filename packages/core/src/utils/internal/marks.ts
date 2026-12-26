/** Stand around a value while the words are read, so that nothing in it is taken for a tag. Unicode promises that no text has them. */
export const marks = { begin: "\uFDD0", end: "\uFDD1" };
