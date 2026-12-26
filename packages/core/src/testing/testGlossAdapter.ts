import { adapterLaws } from "src/testing/adapterLaws";
import type { AdapterFixture } from "src/types/testing/AdapterFixture";
import { describe, expect, test } from "vitest";

/**
 * Tests that an adapter of your own keeps what Gloss relies on. It runs in Vitest.
 *
 * @example
 * testGlossAdapter({
 *   name: "mine",
 *   create: () => mine(),
 *   write: { hello: (greeting) => `${greeting} {name}`, days, moment, broken },
 * });
 */
export const testGlossAdapter = ({ name, create, write }: AdapterFixture) => {
  describe(`${name} keeps what every adapter keeps`, () => {
    for (const [law, keep] of Object.entries(adapterLaws)) {
      test(law, () => {
        expect.hasAssertions();
        keep({ create, write });
      });
    }
  });
};
