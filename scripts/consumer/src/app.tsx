import { GlossProvider } from "@priemskiyyy/gloss-react";
import { renderToStaticMarkup } from "react-dom/server";
import { sayOld } from "../old.js";
import { gloss } from "./gloss.js";
import { Page } from "./Page.js";

// An app that uses the packed packages. scripts/verify-packages.mjs compiles and runs it, once `gloss` has translated it.

for (const header of ["uk-UA,uk;q=0.9", "fr"]) {
  const page = await gloss.in(gloss.match(header));

  console.log(
    renderToStaticMarkup(
      <GlossProvider gloss={page}>
        <Page days={3} />
      </GlossProvider>,
    ),
  );
}

console.log(await sayOld());
