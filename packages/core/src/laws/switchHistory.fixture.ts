import fc from "fast-check";

/** `pl` stands in the code. The others come from a file, and `en` only where the app has one for its source. */
export type Tongue = "en" | "uk" | "de" | "pl";

export type Step =
  | { act: "choose"; language: Tongue }
  | { act: "start" }
  | { act: "page"; language: Tongue }
  | { act: "arrive"; language: Tongue; brings: "words" | "nothing" | "a page" }
  | { act: "the store answers" };

/** One app, and what happens to it. */
export type History = {
  hasSourceFile: boolean;
  store: "quick" | "slow" | "broken";
  /** What an earlier visit left behind. */
  kept: string | null;
  /** What the device says. */
  device: string | null;
  steps: Step[];
};

const tongue = fc.constantFrom<Tongue>("en", "uk", "de", "pl");

const step: fc.Arbitrary<Step> = fc.oneof(
  {
    weight: 4,
    arbitrary: fc.record({
      act: fc.constant<"choose">("choose"),
      language: tongue,
    }),
  },
  { weight: 1, arbitrary: fc.record({ act: fc.constant<"start">("start") }) },
  {
    weight: 1,
    arbitrary: fc.record({
      act: fc.constant<"page">("page"),
      language: tongue,
    }),
  },
  {
    weight: 6,
    arbitrary: fc.record({
      act: fc.constant<"arrive">("arrive"),
      language: tongue,
      brings: fc.constantFrom<"words" | "nothing" | "a page">(
        "words",
        "words",
        "nothing",
        "a page",
      ),
    }),
  },
  {
    weight: 2,
    arbitrary: fc.record({
      act: fc.constant<"the store answers">("the store answers"),
    }),
  },
);

export const histories: fc.Arbitrary<History> = fc.record({
  hasSourceFile: fc.boolean(),
  store: fc.constantFrom<History["store"]>("quick", "slow", "broken"),
  kept: fc.constantFrom(null, "uk", "de", "de-AT", "pl", "xx", "en"),
  device: fc.constantFrom(null, "uk-UA", "pl", "fr"),
  steps: fc.array(step, { minLength: 1, maxLength: 14 }),
});
