import { followTexts } from "src/utils/internal/followTexts";
import { describe, expect, test } from "vitest";

const fresh = (text: string, files = ["new.ts"], id = text) => ({
  id,
  text,
  files,
});

const old = (text: string, files = ["old.ts"], id = text) => ({
  id,
  text,
  files,
  isGone: true,
});

const follow = (...given: Parameters<typeof followTexts>) =>
  Object.fromEntries(
    [...followTexts(...given)].map(([id, match]) => [id, match.id]),
  );

describe("the very same text under another id", () => {
  test("takes the one from the same file", () => {
    expect(
      follow(
        [fresh("Open", ["b.ts"], "x"), fresh("Open", ["a.ts"], "y")],
        [old("Open", ["a.ts"], "a"), old("Open", ["b.ts"], "b")],
      ),
    ).toEqual({ x: "b", y: "a" });
  });

  test("shares one that is still in use, or that somebody took", () => {
    const [gone, used] = [
      old("Open", ["a.ts"], "gone"),
      { ...old("Open", ["b.ts"], "used"), isGone: false },
    ];

    expect(
      followTexts(
        [fresh("Open", ["b.ts"], "x"), fresh("Open", ["b.ts"], "y")],
        [gone, used],
      ),
    ).toEqual(
      new Map([
        ["x", { id: "gone", isShared: false }],
        ["y", { id: "used", isShared: true }],
      ]),
    );
    expect(followTexts([fresh("Open", ["c.ts"], "x")], [used])).toEqual(
      new Map([["x", { id: "used", isShared: true }]]),
    );
  });
});

describe("a text that changed", () => {
  test("follows the one that is most alike", () => {
    expect(
      follow(
        [fresh("Save the changes now"), fresh("Save these changes")],
        [old("Save the changes"), old("Save these changes!")],
      ),
    ).toEqual({
      "Save the changes now": "Save the changes",
      "Save these changes": "Save these changes!",
    });
  });

  test("the best pair is taken first, whichever comes first", () => {
    expect(
      follow(
        [fresh("Delete the files"), fresh("Delete the file now")],
        [old("Delete the file no")],
      ),
    ).toEqual({ "Delete the file now": "Delete the file no" });
  });

  test("the same file speaks for it", () => {
    const [text, before] = ["Delete this file now", "Delete a file"];

    expect(follow([fresh(text)], [old(before)])).toEqual({});
    expect(follow([fresh(text, ["a.ts"])], [old(before, ["a.ts"])])).toEqual({
      [text]: before,
    });
  });

  test("another text does not", () => {
    expect(follow([fresh("Pay now")], [old("Log out")])).toEqual({});
    // Twice as long is another text.
    expect(
      follow(
        [fresh("Save, save, save, save", ["a.ts"])],
        [old("Save, save", ["a.ts"])],
      ),
    ).toEqual({});
    expect(follow([fresh("No")], [old("No!")])).toEqual({});
    expect(
      follow([fresh("Pay now!")], [{ ...old("Pay now"), isGone: false }]),
    ).toEqual({});
  });

  // Every text against every other one would take minutes.
  test("two thousand texts that all changed are followed, though they are so alike", () => {
    const texts = Array.from(
      { length: 2_000 },
      (_, index) =>
        `The ${index} bees of garden ${index * 7} fly home to ${index % 13}`,
    );

    const matches = follow(
      texts.map((text) => fresh(`${text}!`)),
      texts.map((text) => old(text)),
    );

    expect(Object.keys(matches)).toHaveLength(2_000);
    expect(texts.filter((text) => matches[`${text}!`] !== text)).toEqual([]);
  });
});
