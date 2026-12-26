import type { Translate } from "src/index";

declare const t: Translate<"icu", false>;
declare const count: number;
declare const name: string;
declare const at: Date;
declare const role: "OWNER" | "MEMBER";
declare const flag: boolean;

export const right: string[] = [
  t("Open"),
  t("1 < 2 and 3 > 2"),
  t("Don't stop"),
  t("It costs '{'5'}'"),
  t("Order ''#{name}'' and '#'{name}", { name }),
  t("{count, plural, one {Number '#'} other {'#' and #}}", { count }),
  t("Read <умови>{імʼя}</умови>", { імʼя: name, умови: (words) => words }),
  t("Hello {name}", { name }),
  t("Hello {name}", { name: count }),
  t("Hello { name }", { name }),
  t("{count, plural, one {# day} other {# days}}", { count }),
  t("{count, plural, =0 {none} offset:1 one {# more} other {# more}}", {
    count,
  }),
  t("{count, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}", {
    count,
  }),
  t("{role, select, OWNER {Owner} other {Member}}", { role }),
  t("{role, select, OWNER {Owner} other {Member}}", { role: "anything" }),
  t("{flag, select, true {yes} other {no}}", { flag }),
  t("{count, number} {count, number, percent}", { count }),
  t("{at, date} {at, date, long} {at, time, short} {at, date, ::yMMMd}", {
    at,
  }),
  t("{count, plural, one {{name} has # day} other {{name} has # days}}", {
    count,
    name,
  }),
  t("Read <b>it</b>, <b>{name}</b><br/>", {
    name,
    b: (words) => words.toUpperCase(),
    br: () => "\n",
  }),
  t("Read <my-link>it</my-link>", { "my-link": (words) => words }),
  t.as("verb", "Open"),
  t.as("verb", "Open {name}", { name }),
];

// @ts-expect-error the value is forgotten
t("Hello {name}");
// @ts-expect-error two are forgotten
t("Hello {name}, <b>welcome</b>");
// @ts-expect-error one of two is forgotten
t("Hello {name} {count, number}", { name });
// @ts-expect-error it is misspelt
t("Hello {name}", { nam: name });
// @ts-expect-error nothing is no value
t("Hello {name}", { name: undefined });
// @ts-expect-error neither is null
t("Hello {name}", { name: null });
// @ts-expect-error an object would show as [object Object]
t("Hello {name}", { name: { first: name } });
// @ts-expect-error there is nothing to fill in
t("Open", { name });
// @ts-expect-error nor to fill with nothing
t("Open", {});
// @ts-expect-error counting takes a number
t("{count, plural, one {# day} other {# days}}", { count: "1" });
// @ts-expect-error a date is no text
t("{at, date}", { at: "today" });
// @ts-expect-error a tag is a function
t("<b>x</b>", { b: 1 });
// @ts-expect-error it gives a string outside of React
t("<b>x</b>", { b: () => 5 });

// @ts-expect-error a text that is put together cannot be found
t(name);
// @ts-expect-error this one is put together too
t(`Hello ${name}`);
// @ts-expect-error nothing to translate
t("");
// @ts-expect-error the brace stays open
t("Hello {name");
// @ts-expect-error the brace closes nothing
t("Hello name}");
// @ts-expect-error in a plural this shows the braces, and nobody can read it elsewhere
t("Order '#{name}'");
// @ts-expect-error this is no name
t("Hello {your name}", { "your name": name });
// @ts-expect-error every other number would show nothing
t("{count, plural, one {# day}}", { count });
// @ts-expect-error every other word would show nothing
t("{role, select, OWNER {Owner}}", { role });
// @ts-expect-error a form that does not exist
t("{count, plural, one {# day} others {x} other {# days}}", { count });
// @ts-expect-error a choice without anything to choose
t("{count, plural}", { count });
// @ts-expect-error there is no such kind
t("{count, spellout}", { count });
// @ts-expect-error a currency needs its code
t("{count, number, currency}", { count });
// @ts-expect-error there is no such style
t("{at, date, tiny}", { at });
// @ts-expect-error the tag stays open
t("<b>x", { b: (words: string) => words });
// @ts-expect-error the tag closes nothing
t("x</b>", { b: (words: string) => words });
// @ts-expect-error the tags cross
t("<b><i>x</b></i>", { b: (one: string) => one, i: (one: string) => one });
// @ts-expect-error one name for two things
t("<b>{b}</b>", { b: name });
// @ts-expect-error a meaning that is put together cannot be found
t.as(name, "Open");
