import { listTags } from "src/utils/listTags";
import { expect, test } from "vitest";

test("each tag is named once, in every alphabet", () => {
  expect(
    listTags('<link href="/">a</link> <br/> <br /> <умови>b</умови> <link>c'),
  ).toEqual(["link", "br", "умови"]);
});

test("a sign between two numbers is no tag", () => {
  expect(listTags("1 < 2 > 1, <{name}>, a <- b, </link>")).toEqual([]);
});
