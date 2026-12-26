/**
 * What people really type into a field, and what breaks an app that did not expect it: code, nothing, signs that run from right to left, and signs that are one to the eye and several to a computer.
 *
 * @example
 * test.each(hardTexts)("greets %j", (name) => {
 *   expect(gloss.t("Hello {name}", { name })).toBe(`Hello ${name}`);
 * });
 */
export const hardTexts: [string, ...string[]] = [
  "O'Brien",
  "",
  " ",
  "<b>bold</b>",
  "</p><script>alert(1)</script>",
  "{hacked}",
  "{{hacked}}",
  "{hacked, plural, one {#} other {#}}",
  "$t(hacked)",
  "a < b && c > d",
  "100 %",
  "C:\\new\\table",
  "$& $1 $$",
  "&amp; &lt;",
  "שלום עולם",
  "\u{1F469}\u200D\u{1F469}\u200D\u{1F467}\u200D\u{1F466}",
  "e\u0301",
  "two\nlines",
  "Ґанок ".repeat(200),
  "constructor",
  "__proto__",
];
