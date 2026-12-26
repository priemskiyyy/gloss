import { createMockAdapter } from "src/mock/createMockAdapter";
import { adapterLaws } from "src/testing/adapterLaws";
import { testGlossAdapter } from "src/testing/testGlossAdapter";
import { afterAll, expect, vi } from "vitest";

// The laws themselves have tests of their own. Here it counts that each of them runs, with the fixture and in any order.
const kept: string[] = [];

vi.mock("src/testing/adapterLaws", () => ({
  adapterLaws: Object.fromEntries(
    ["one law", "another law"].map((law) => [
      law,
      ({ write }: { write: { moment: string } }) => {
        expect(write.moment).toBe("{at}");
        kept.push(law);
      },
    ]),
  ),
}));

testGlossAdapter({
  name: "mock",
  create: () => createMockAdapter().adapter,
  write: {
    hello: (greeting) => `${greeting} {name}`,
    days: { text: "{count} days", uk: {}, withoutMany: {} },
    moment: "{at}",
    broken: [],
  },
});

afterAll(() => {
  expect(new Set(kept)).toEqual(new Set(Object.keys(adapterLaws)));
});
