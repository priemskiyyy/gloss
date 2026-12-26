import { GlossProvider } from "@priemskiyyy/gloss-react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { App } from "src/App";
import { createGloss } from "src/gloss";
import { readCookie } from "src/readCookie";

const { gloss } = createGloss();

/** One page for one request. What was chosen before wins over what the browser would like. */
export const render = async ({
  cookies,
  wanted,
}: {
  cookies: string;
  wanted: string | null;
}) => {
  const page = await gloss.in(
    gloss.match(readCookie(cookies, "gloss.language") ?? wanted),
  );

  return {
    language: page.language.id,
    direction: page.language.direction,
    body: renderToString(
      <StrictMode>
        <GlossProvider gloss={page}>
          <App />
        </GlossProvider>
      </StrictMode>,
    ),
  };
};
