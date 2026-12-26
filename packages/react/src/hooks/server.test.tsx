import { setTimeout as wait } from "node:timers/promises";
import { renderToString } from "react-dom/server";
import { GlossProvider } from "src/context/GlossProvider";
import { createApp } from "src/hooks/createApp.fixture";
import { useGloss } from "src/hooks/useGloss";
import { useLanguage } from "src/hooks/useLanguage";
import { expect, test } from "vitest";

const Page = () => {
  const { t } = useGloss();
  const { id, direction } = useLanguage();

  return (
    <p lang={id} dir={direction}>
      {t("Hello {name}", { name: "Ada" })}
    </p>
  );
};

test("300 requests at once do not mix their languages", async () => {
  const { gloss } = createApp();

  const pages = await Promise.all(
    Array.from({ length: 300 }, async (_, index) => {
      const header = index % 2 === 0 ? "uk-UA,uk;q=0.9" : "ja";
      const page = await gloss.in(gloss.match(header));

      await wait(index % 5);

      return renderToString(
        <GlossProvider gloss={page}>
          <Page />
        </GlossProvider>,
      );
    }),
  );

  expect(new Set(pages)).toEqual(
    new Set([
      '<p lang="uk" dir="ltr">Привіт Ada</p>',
      '<p lang="en" dir="ltr">Hello Ada</p>',
    ]),
  );
  expect(gloss.language.id).toBe("en");
});
