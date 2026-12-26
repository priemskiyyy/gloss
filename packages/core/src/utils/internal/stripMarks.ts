export const stripMarks = (words: string) =>
  words.replaceAll(/[\uFDD0\uFDD1]/g, "");
