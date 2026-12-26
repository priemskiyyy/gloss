import { GlossProvider } from "@priemskiyyy/gloss-react";
import { StrictMode, useEffect } from "react";
import { hydrateRoot } from "react-dom/client";
import { App } from "src/App";
import { createGloss } from "src/gloss";
import { seen } from "src/seen";

const { gloss, errors } = createGloss();

declare global {
  interface Window {
    gloss: typeof gloss;
    errors: typeof errors;
    seen: typeof seen;
    isAwake?: boolean;
  }
}

Object.assign(window, { gloss, errors, seen });

const root = document.getElementById("root");

if (root === null) {
  throw new Error("The page has no root.");
}

const readTexts = () =>
  Array.from(
    document.querySelectorAll("[data-text]"),
    ({ textContent }) => textContent,
  ).join(" | ");

// It is called once for all that changed together, so two languages on one page would stand here.
new MutationObserver(() => {
  const now = readTexts();

  if (now !== seen.pages.at(-1)) {
    seen.pages.push(now);
  }
}).observe(root, { subtree: true, childList: true, characterData: true });

gloss.subscribe(() => {
  const { id, direction } = gloss.language;

  document.documentElement.lang = id;
  document.documentElement.dir = direction;
});

// Safari has no `requestIdleCallback`, so React says itself when the page is its own.
const Awake = () => {
  useEffect(() => {
    requestAnimationFrame(() => {
      window.isAwake = true;
    });
  }, []);

  return null;
};

await gloss.start();

hydrateRoot(
  root,
  <StrictMode>
    <GlossProvider gloss={gloss}>
      <App />
      <Awake />
    </GlossProvider>
  </StrictMode>,
  {
    onRecoverableError: (error) => {
      seen.mismatches.push(String(error));
    },
  },
);
