---
title: "Servers"
description: "One language for each request, a first page that is right already, and emails."
---

# Servers

A server speaks many languages at the same moment. So nothing is switched there: each request asks for a page in its own language, and no request hears of another one.

```ts
// src/gloss.ts
import { browser, cookie, Gloss } from "@priemskiyyy/gloss";
import { lingui } from "@priemskiyyy/gloss-lingui";

export const gloss = new Gloss({
  source: "en",
  adapter: lingui(),
  languages: {
    uk: () => import("src/languages/uk.json"),
    de: () => import("src/languages/de.json"),
  },
  storage: cookie(),
  detect: browser(),
  onError: (error) => console.error(error),
});

declare module "@priemskiyyy/gloss-react" {
  interface Register {
    gloss: typeof gloss;
  }
}
```

A bundler and `tsx` read a `.json` as it is. Plain Node wants to be told: `import("./languages/uk.json", { with: { type: "json" } })`.

## A page

This is [Hono](https://hono.dev). Any other server does the same three things: it finds the language, takes a page, and says the language in the HTML.

```tsx
// src/server.tsx
import { GlossProvider } from "@priemskiyyy/gloss-react";
import { Hono } from "hono";
import { getCookie } from "hono/cookie";
import { renderToString } from "react-dom/server";
import { App } from "src/App";
import { gloss } from "src/gloss";

const app = new Hono();

app.get("/", async (c) => {
  const chosen = getCookie(c, "gloss.language");
  const page = await gloss.in(
    gloss.match(chosen ?? c.req.header("accept-language")),
  );

  const { id, direction } = page.language;
  const body = renderToString(
    <GlossProvider gloss={page}>
      <App />
    </GlossProvider>,
  );

  c.header("Vary", "Accept-Language, Cookie");

  return c.html(
    `<!doctype html><html lang="${id}" dir="${direction}"><div id="root">${body}</div><script type="module" src="/client.js"></script></html>`,
  );
});

export default app;
```

- `match` takes one language, a list or the header, and always gives one of yours. Nobody has to check what a browser sent.
- `in` loads the file once, and every later request has it at once. When the file does not come, it throws a `GlossError`, so a job can try again.
- The page cannot be switched. `set` answers `failed` there, with the code `one-language`.

`/client.js` is the file of the next chapter, as your bundler builds it.

## The browser takes over

The browser has to begin in the language that the server chose, or React throws the page away and people see it change. `localStorage` is no help, because a server cannot read it. Keep the choice in a cookie, with `storage: cookie()` in `src/gloss.ts`. The server starts with the same line, and reads the header as above.

```tsx
// src/client.tsx
import { GlossProvider } from "@priemskiyyy/gloss-react";
import { hydrateRoot } from "react-dom/client";
import { App } from "src/App";
import { gloss } from "src/gloss";

gloss.subscribe(() => {
  document.documentElement.lang = gloss.language.id;
  document.documentElement.dir = gloss.language.direction;
});

await gloss.start();

const root = document.getElementById("root");

if (root !== null) {
  hydrateRoot(
    root,
    <GlossProvider gloss={gloss}>
      <App />
    </GlossProvider>,
  );
}
```

```tsx
// src/App.tsx
import { useGloss } from "@priemskiyyy/gloss-react";

export const App = () => {
  const { t } = useGloss();

  return <h1>{t("Your cart")}</h1>;
};
```

Without a cookie both sides ask the browser: the server reads `accept-language`, and `browser()` reads `navigator.languages`. They name the same languages in the same order.

A test in a real browser does exactly this, and counts what React had to throw away: nothing.

## The same time on both sides

A server is often in another time zone than whoever reads the page. Then the first page says "14:00" and the browser "16:00", and React throws the page away. The language has nothing to do with that, and a cookie helps here too. Let the browser say where it is:

```ts
document.cookie = `timeZone=${encodeURIComponent(
  Intl.DateTimeFormat().resolvedOptions().timeZone,
)}; path=/; max-age=31536000; samesite=lax`;
```

And hand it to the page:

```ts
import type { Context } from "hono";
import { getCookie } from "hono/cookie";
import { gloss } from "src/gloss";

export const openPage = (c: Context) =>
  gloss.in(gloss.match(getCookie(c, "gloss.language")), {
    timeZone: getCookie(c, "timeZone"),
  });
```

On the very first visit there is no such cookie. Show a time there only after the page is alive, in an effect. A time zone that nobody knows breaks nothing: the page gets the one of the server, and `onError` hears of it.

## An email

Write it in the language and in the time zone of whoever reads it, and not of whoever caused it:

```ts
import { gloss } from "src/gloss";

type User = { name: string; language: string; timeZone: string };

export const writeReminder = async (user: User, at: Date) => {
  const { t, format } = await gloss.in(gloss.match(user.language), {
    timeZone: user.timeZone,
  });

  return {
    subject: t("See you tomorrow, {name}", { name: user.name }),
    text: t("We meet at {time}", {
      time: format.date(at, { timeStyle: "short" }),
    }),
  };
};
```

Values are not escaped, because Gloss does not know what your email is made of. React does it for you. If you put HTML together by hand, escape what you put in.
