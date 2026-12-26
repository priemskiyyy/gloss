import { createMockAdapter } from "src/mock/createMockAdapter";
import { createExaminer } from "src/utils/createExaminer";
import { expect, test } from "vitest";

const TEXT = "Read <a>{what}</a>";

const examine = (words: string, tags = ["a"]) =>
  createExaminer({
    adapter: createMockAdapter().adapter,
    source: "en",
    language: "uk",
    catalog: { [TEXT]: words },
  })({ id: TEXT, text: TEXT }, { values: { what: "<b>it</b>" }, tags });

test("gives the words as people see them", () => {
  expect(examine("<a>{what}</a>, читати")).toEqual({
    words: "<b>it</b>, читати",
    faults: [],
  });
  // Without a translation it is the text itself.
  expect(examine("")).toEqual({ words: "Read <b>it</b>", faults: [] });
});

test("names what nobody should see", () => {
  expect(examine("<a></a>").faults).toEqual(["nothing stands in <a>"]);
  expect(examine("<a>{what}").faults).toEqual([
    "a tag does not begin or does not end",
  ]);
  expect(examine("<a> </a>", []).faults).toEqual(["it is empty"]);
});

test("throws what the adapter throws", () => {
  expect(() => examine("{who}")).toThrow("Nothing for {who}");
});
