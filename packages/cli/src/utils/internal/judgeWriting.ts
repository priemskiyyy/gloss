import type { Remark } from "src/types/Remark";

const readEnds = (words: string) => ({
  start: words.slice(0, words.length - words.trimStart().length),
  end: words.slice(words.trimEnd().length),
});

// JavaScript writes `${name}`, and Ruby `%{name}`.
const SIGN = /[$%]\{/;

// "OK" and "E-mail" are the same in many languages.
const MOST_SAME = 2;

/** What only looks odd, without a word of the language. */
export const judgeWriting = ({
  text,
  words,
  isSameLanguage,
}: {
  text: string;
  words: string;
  /** As British and American English, which share most texts. */
  isSameLanguage: boolean;
}) => {
  const remarks: Remark[] = [];

  const [ends, own] = [readEnds(text), readEnds(words)];

  if (ends.start !== own.start || ends.end !== own.end) {
    remarks.push({
      kind: "odd",
      said: "begins or ends with other spaces than the text",
    });
  }

  if (SIGN.test(words) && !SIGN.test(text)) {
    remarks.push({
      kind: "odd",
      said: 'has a "$" or a "%" in front of a value, and the text has none',
    });
  }

  if (
    !isSameLanguage &&
    text === words &&
    [...text.matchAll(/\p{L}+/gu)].length > MOST_SAME
  ) {
    remarks.push({ kind: "odd", said: "is still the text itself" });
  }

  return remarks;
};
