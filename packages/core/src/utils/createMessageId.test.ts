import { createMessageId } from "src/utils/createMessageId";
import { expect, test } from "vitest";

test("the text is the id, and one word with two meanings has two", () => {
  expect(createMessageId("Open")).toBe("Open");
  expect(createMessageId("Open", "verb")).toBe("Open [verb]");
});
