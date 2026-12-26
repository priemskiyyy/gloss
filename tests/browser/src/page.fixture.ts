import { expect, test as base } from "@playwright/test";
import type { Page } from "@playwright/test";

type Fixtures = {
  /** The errors and warnings of the browser since the last visit. */
  problems: string[];
  visit: () => Promise<Page>;
  read: () => Promise<string>;
};

export const test = base.extend<Fixtures>({
  problems: async ({ page }, use) => {
    const problems: string[] = [];

    page.on("console", (message) => {
      if (["error", "warning"].includes(message.type())) {
        problems.push(message.text());
      }
    });
    page.on("pageerror", (error) => problems.push(error.message));

    await use(problems);
  },
  visit: async ({ page, problems }, use) => {
    await use(async () => {
      problems.length = 0;
      await page.goto("/");
      await page.waitForFunction(() => window.isAwake === true);

      return page;
    });
  },
  read: async ({ page }, use) => {
    await use(async () =>
      (await page.locator("[data-text]").allTextContents()).join(" | "),
    );
  },
});

export { expect };
