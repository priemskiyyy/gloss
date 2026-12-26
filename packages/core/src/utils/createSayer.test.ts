import { mislabel } from "src/laws/mislabel.fixture";
import { createMockAdapter } from "src/mock/createMockAdapter";
import type { Catalog } from "src/types/Catalog";
import { createSayer } from "src/utils/createSayer";
import { expect, test } from "vitest";

const open = (uk: Catalog, language = "uk") =>
  createSayer({
    adapter: createMockAdapter().adapter,
    source: "en",
    language,
    catalogs: { uk },
  });

const PAY = { id: "Cart.pay", text: "Pay <b>{sum}</b>" };
const VALUES = { sum: "5 €", b: (words: string) => words };

test("says what an app shows, and what it told", async () => {
  const say = await open({ "Cart.pay": "Сплатити <b>{sum}</b>" });

  expect(say(PAY, VALUES)).toEqual({ words: "Сплатити 5 €", told: [] });
  expect(say({ id: "Hi", text: "Hi" }, {})).toEqual({
    words: "Hi",
    told: ["text-missing"],
  });
});

test("the source stands in for what is broken", async () => {
  const say = await open({ "Cart.pay": "Сплатити <b>{sum}" });

  expect(say(PAY, VALUES)).toEqual({
    words: "Pay 5 €",
    told: ["text-broken"],
  });
});

test("what one text told is not told of the next one", async () => {
  const say = await open({
    "Cart.pay": "Сплатити <b>{sum}",
    "Cart.title": "Кошик",
  });

  expect(say(PAY, VALUES).told).toEqual(["text-broken"]);
  expect(say({ id: "Cart.title", text: "Cart" }, {})).toEqual({
    words: "Кошик",
    told: [],
  });
});

test("the source itself has nothing to tell", async () => {
  const say = await open({}, "en");

  expect(say(PAY, VALUES)).toEqual({ words: "Pay 5 €", told: [] });
});

test("throws when the catalog is none", async () => {
  await expect(open(mislabel("<html>"))).rejects.toThrow(
    'the file of "uk" did not come',
  );
});
