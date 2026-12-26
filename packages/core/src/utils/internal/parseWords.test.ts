import { markValue } from "src/utils/internal/markValue";
import { parseWords } from "src/utils/internal/parseWords";
import { describe, expect, test } from "vitest";

const words = (text: string) => ({ kind: "words", text });
const value = (text: string) => ({ kind: "value", text });

const tag = (name: string, ...nodes: unknown[]) => ({
  kind: "tag",
  name,
  nodes,
});

describe("parseWords", () => {
  test("finds tags in tags, and what stands around them", () => {
    expect(parseWords("a <b>c <i>d</i></b> e")).toEqual({
      nodes: [
        words("a "),
        tag("b", words("c "), tag("i", words("d"))),
        words(" e"),
      ],
      isWhole: true,
    });
  });

  test("a tag may be alone, and may have a hyphen", () => {
    expect(parseWords("a<br/>b<line-break />")).toEqual({
      nodes: [words("a"), tag("br"), words("b"), tag("line-break")],
      isWhole: true,
    });
  });

  test("a tag may be called in any alphabet, as the types allow it", () => {
    expect(parseWords('<умови href="/x">а</умови><名前/>').nodes).toEqual([
      tag("умови", words("а")),
      tag("名前"),
    ]);
  });

  test("the same tag may stand in itself", () => {
    expect(parseWords("<b>a<b>c</b></b>").nodes).toEqual([
      tag("b", words("a"), tag("b", words("c"))),
    ]);
  });

  test("a marked value is never a tag", () => {
    const [open, close] = [markValue("</b><i>"), markValue("")];

    expect(parseWords(`<b>${open}</b>${close}`)).toEqual({
      nodes: [tag("b", value("</b><i>")), value("")],
      isWhole: true,
    });
  });

  test("a tag of a translation may have attributes, and nobody sees them", () => {
    const link = `<a href="/x?a=1>2" target='_blank' data-x=1>c</a>`;

    expect(parseWords(link)).toEqual({
      nodes: [tag("a", words("c"))],
      isWhole: true,
    });
  });

  test.each(["1 < 2 > 0", "a <- b -> c", "<3", "<>", "< b>", "<a, b>"])(
    "%s is no tag",
    (text) => {
      expect(parseWords(text)).toEqual({
        nodes: [words(text)],
        isWhole: true,
      });
    },
  );

  test("a tag that does not fit is only its words, and that is noticed", () => {
    expect(parseWords("a <b>c")).toEqual({
      nodes: [words("a "), words("c")],
      isWhole: false,
    });
    expect(parseWords("a</b>c")).toEqual({
      nodes: [words("a"), words("c")],
      isWhole: false,
    });
    expect(parseWords("<b>a<i>c</b>d</i>")).toEqual({
      nodes: [tag("b", words("a"), words("c")), words("d")],
      isWhole: false,
    });
  });
});
