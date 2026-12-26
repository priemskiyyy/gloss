import { readCalls } from "src/utils/internal/readCalls";
import { describe, expect, test } from "vitest";

const read = (code: string, { file = "a.tsx", hasKeys = false } = {}) =>
  readCalls(code, { file, hasKeys }).map(({ line, note, texts }) => ({
    line,
    note,
    texts,
  }));

const listIds = (code: string, options = {}) =>
  read(code, options).map(({ texts }) => texts?.map(({ id }) => id) ?? null);

describe("which calls count", () => {
  test("t, t.as and gloss.t, wherever they stand", () => {
    expect(
      listIds(
        `const a = t("A"); gloss.t("B"); const c = <p title={t("C")}>{t.as("verb", "Open")}</p>; app.gloss.t.as("state", "Open"); t<"D">("D");`,
      ),
    ).toEqual([["A"], ["B"], ["C"], ["Open [verb]"], ["Open [state]"], ["D"]]);
  });

  test("t in whatever the compiler wanted around it", () => {
    expect(
      listIds(
        't!("A"); (t)("B"); (t as T)("C"); t?.("D"); (gloss.t satisfies T)("F")',
      ),
    ).toEqual([["A"], ["B"], ["C"], ["D"], ["F"]]);
    // Each in a file of its own. One call that is found gets the whole file parsed, and would hide the others.
    expect(listIds('t?.as("verb", "Open")')).toEqual([["Open [verb]"]]);
    expect(listIds('t!.as("verb", "Open")')).toEqual([["Open [verb]"]]);
    expect(listIds('t!("A")')).toEqual([["A"]]);
    expect(listIds('(t)("A")')).toEqual([["A"]]);
  });

  test("other functions do not", () => {
    expect(
      listIds('at("A"); t; t(); t.of("B"); it("C"); as("D", "E")'),
    ).toEqual([]);
    expect(listIds('test("t(1)")')).toEqual([]);
  });

  test("also in plain JavaScript", () => {
    expect(read('const a = <p>{t("A")}</p>;', { file: "a.js" })).toHaveLength(
      1,
    );
    expect(read('t(<string>"A")', { file: "a.ts" })).toHaveLength(1);
  });
});

describe("which texts they have", () => {
  test("one that is written in pieces is still plain", () => {
    expect(
      listIds(
        't("a" + "b"); t(("c")); t(`d`); t("e" as const); t("f" satisfies string)',
      ),
    ).toEqual([["ab"], ["c"], ["d"], ["e"], ["f"]]);
  });

  test("a choice has both", () => {
    expect(
      listIds(
        't(isOpen ? "Open" : "Closed"); t("Door " + (isOpen ? "open" : "closed"))',
      ),
    ).toEqual([
      ["Open", "Closed"],
      ["Door open", "Door closed"],
    ]);
  });

  test("one that is put together while the app runs has none", () => {
    expect(
      listIds(
        't("Hello " + name); t(`Hi ${name}`); t(name); t(isOpen ? "Open" : name); t.as(meaning, "Open"); t.as("verb"); t("a" - "b"); t(name + " waits"); t(isOpen ? name : "Closed")',
      ),
    ).toEqual([null, null, null, null, null, null, null, null, null]);
  });

  test("with keys, the first is the key, and there is no `t.as`", () => {
    expect(
      listIds(
        't("Cart.title", "Cart"); t(key, "Cart"); t("Cart.title"); t(isOpen ? "a" : "b", "Cart"); t.as("verb", "Open")',
        { hasKeys: true },
      ),
    ).toEqual([["Cart.title"], null, null, null]);
  });
});

describe("notes for translators", () => {
  const listNotes = (code: string) => read(code).map(({ note }) => note);

  test("stand above the line, or on it", () => {
    expect(
      listNotes(`// Translators: a button
const pay = t("Pay");
/* translator: a title */ t("Cart");
t("Open"); // Translators: a verb
t("Close");`),
    ).toEqual(["a button", "a title", "a verb", null]);
  });

  test("may have several lines", () => {
    expect(
      listNotes(`// Translators: a button,
// below the price
t("Pay");
/**
 * Translators: a title,
 * in the cart
 */
t("Cart");
{/* Translators: in JSX */}
t("Hi");`),
    ).toEqual(["a button, below the price", "a title, in the cart", "in JSX"]);
  });

  test("count for the next text, also when it stands some lines below", () => {
    expect(
      listNotes(`<View>
  {/* Translators: the verb, and not the adjective */}
  <Button
    onPress={open}
    label={t("Open")}
    hint={t("Shows more")}
  />
</View>;
// Translators: nothing comes after it`),
    ).toEqual(["the verb, and not the adjective", null]);
  });

  test("count for each text of the line, and for no other comment", () => {
    expect(
      listNotes(`// Translators: a table
row(t("A"), t("B"));

// Buttons
t("C");`),
    ).toEqual(["a table", "a table", null]);
  });
});

test("a file with a mistake is named, as nobody knows which texts it lost", () => {
  expect(() =>
    read(`t("A");
<<<<<<< HEAD
t("B");`),
  ).toThrow(
    "a.tsx:2 has a mistake, so nobody knows which texts are in it: Merge conflict marker encountered.",
  );
});
