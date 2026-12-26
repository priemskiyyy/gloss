import type { Syntax, Translate } from "src/index";

type Node = { node: true } | string | null | undefined;

declare const icu: Translate<"icu", false>;
declare const icuNodes: Translate<"icu", false, Node>;
declare const keyed: Translate<"icu", true>;
declare const t: Translate<"i18next", false>;
declare const name: string;
declare const count: number;
declare const at: Date;

export const right: string[] = [
  t("Open"),
  t("Hello {{name}}, {{- name}}", { name }),
  t("{{user.name}}", { "user.name": name }),
  t("{{count}} days", { count }),
  t("{{at, datetime}} {{count, number}} {{count, currency(EUR)}}", {
    at,
    count,
  }),
  t("{{names, list}}", { names: [name] }),
  t("See <b>{{name}}</b>", { name, b: (words) => words }),
  keyed("Cart.title", "Your cart"),
  keyed("Cart.hi", "Hello {name}", { name }),
];

// @ts-expect-error i18next has two braces
t("Hello {name}");
// @ts-expect-error the value is forgotten
t("Hello {{name}}");
// @ts-expect-error count chooses the form
t("{{count}} days", { count: name });
// @ts-expect-error a list is several texts
t("{{names, list}}", { names: name });
// @ts-expect-error it is never closed
t("Hello {{name");
// @ts-expect-error another text is asked for in the files, as nobody finds it from here
t("Read $t(Terms)");
// @ts-expect-error it closes nothing
t("Hello name}}");
// @ts-expect-error with keys, the key comes first
keyed("Hello {name}", { name });
// @ts-expect-error with keys, the text is needed too
keyed("Cart.title");
// @ts-expect-error a key that is put together cannot be found
keyed(name, "Your cart");

// A function that takes the words of React takes those outside of it too, and never the other way around.
export const wider: Translate<"icu", false, Node> = icu;
// @ts-expect-error its tags give elements, and a string is expected
export const narrower: Translate<"icu", false> = icuNodes;
// @ts-expect-error its texts are written another way
export const other: Translate<"icu", false> = t;
// @ts-expect-error it takes a key first
export const withoutKeys: Translate<"icu", false> = keyed;

// What the hooks of an app without `Register` give.
declare const unclear: Translate<Syntax, false>;

export const plain: string = unclear("Open");
// @ts-expect-error nobody knows whether a value has one brace or two
unclear("Hello {name}", { name });
