import { expect, test } from "src/page.fixture";
import { words } from "src/words.fixture";

const reset = () => {
  window.seen.renders = {};
  window.seen.pages = [];
};

test("a page of the server wakes up in its language, without a word from React", async ({
  page,
  problems,
  read,
  visit,
}) => {
  const answer = await page.request.get("/", {
    headers: { "accept-language": "uk-UA,uk;q=0.9,en;q=0.8" },
  });

  expect(await answer.text()).toContain("Привіт Ada");

  await visit();

  expect(await read()).toBe(words.uk);
  expect(await page.evaluate(() => window.seen.mismatches)).toEqual([]);
  expect(await page.evaluate(() => window.seen.pages)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.lang)).toBe("uk");
  expect(problems).toEqual([]);

  // The browser asked for it, and nobody chose it.
  expect(await page.context().cookies()).toEqual([]);
});

test("a switch changes everything at once, also what the React Compiler remembers", async ({
  read,
  visit,
}) => {
  const page = await visit();

  await page.evaluate(reset);
  await page.getByRole("button", { name: "Deutsch" }).click();
  await expect(page.getByLabel("language", { exact: true })).toHaveText(
    "de ready",
  );

  expect(await read()).toBe(words.de);
  expect(await page.evaluate(() => window.seen.pages)).toEqual([
    words.uk,
    words.de,
  ]);
  expect(await page.evaluate(() => window.seen.renders)).toEqual({
    greeting: 1,
    days: 1,
  });
  expect(await page.evaluate(() => document.documentElement.lang)).toBe("de");
});

test("what somebody typed stays, and is never code", async ({ visit }) => {
  const page = await visit();
  const name = "<b>{name}</b> '{' # $&";

  await page.getByLabel("name", { exact: true }).fill(name);
  await expect(page.locator("h1")).toHaveText(`Привіт ${name}`);
  await page.getByRole("button", { name: "English" }).click();
  await expect(page.locator("h1")).toHaveText(`Hello ${name}`);
  expect(await page.locator("h1 b").count()).toBe(0);
});

test("a file that does not come: the words stay, nothing renders, and it may be tried again", async ({
  read,
  visit,
}) => {
  const page = await visit();
  const file = /languages\/fr\.json/;

  await page.evaluate(reset);
  await page.route(file, async (route) => route.abort("internetdisconnected"));
  await page.getByRole("button", { name: "Français" }).click();
  await expect(page.getByLabel("language", { exact: true })).toHaveText(
    "uk failed",
  );

  expect(await read()).toBe(words.uk);
  expect(await page.evaluate(() => window.seen.renders)).toEqual({});
  expect(
    await page.evaluate(() => window.errors.map(({ code }) => code)),
  ).toEqual(["load-failed"]);

  await page.unroute(file);
  await page.route(file, async (route) =>
    route.fulfill({ json: { Settings: "Réglages" } }),
  );
  await page.getByRole("button", { name: "Français" }).click();
  await expect(page.locator("h2")).toHaveText("Réglages");
});

test("a file that is imported may be tried again too, at the latest after a reload", async ({
  read,
  visit,
}) => {
  const page = await visit();
  const file = /languages\/de\.json/;

  await page.route(file, async (route) => route.abort("internetdisconnected"));
  await page.getByRole("button", { name: "Deutsch" }).click();
  await expect(page.getByLabel("language", { exact: true })).toHaveText(
    "uk failed",
  );
  await page.unroute(file);
  await page.getByRole("button", { name: "Deutsch" }).click();

  const language = page.getByLabel("language", { exact: true });

  // What an `import()` does that failed before is up to the browser. Chrome 159 asks the network again. Chromium 153, Firefox and WebKit remember the failure.
  await expect
    .poll(async () => {
      const errors = await page.evaluate(() => window.errors.length);

      return `${await language.textContent()}, errors: ${errors}`;
    })
    .toMatch(/^(?:de ready, errors: 1|uk failed, errors: 2)$/);

  expect(await read()).toBe(
    (await language.textContent()) === "de ready" ? words.de : words.uk,
  );

  await visit();
  await page.getByRole("button", { name: "Deutsch" }).click();
  await expect(page.getByLabel("language", { exact: true })).toHaveText(
    "de ready",
  );
  expect(await read()).toBe(words.de);
});

test("a page for people under the name of a file is no language", async ({
  read,
  visit,
}) => {
  const page = await visit();

  // The server answers this address with the app itself, as many do.
  await page.getByRole("button", { name: "Français" }).click();
  await expect(page.getByLabel("language", { exact: true })).toHaveText(
    "uk failed",
  );
  expect(await read()).toBe(words.uk);
});

test("the last choice wins, whichever file is quicker", async ({
  read,
  visit,
}) => {
  const page = await visit();

  await page.route(/languages\/de\.json/, async (route) => {
    await new Promise((resolve) => {
      setTimeout(resolve, 300);
    });
    await route.continue();
  });

  await page.evaluate(reset);
  await page.getByRole("button", { name: "Deutsch" }).click();
  await expect(page.getByLabel("language", { exact: true })).toHaveText(
    "uk loading",
  );
  await page.getByRole("button", { name: "English" }).click();
  await page.waitForTimeout(500);

  expect(await read()).toBe(words.en);
  expect(await page.evaluate(() => window.seen.pages)).toEqual([
    words.uk,
    words.en,
  ]);
});

test("a choice is still there after a reload, and the server knows it too", async ({
  page,
  problems,
  read,
  visit,
}) => {
  await visit();
  await page.getByRole("button", { name: "Deutsch" }).click();
  await expect(page.locator("h2")).toHaveText("Einstellungen");

  await visit();

  expect(await read()).toBe(words.de);
  expect(await page.evaluate(() => window.seen.pages)).toEqual([]);
  expect(await page.evaluate(() => window.seen.mismatches)).toEqual([]);
  expect(problems).toEqual([]);
});

test("Arabic runs from right to left, and its name is written in both languages", async ({
  visit,
}) => {
  const page = await visit();
  const arabic = page.getByRole("button", { name: "العربية" });

  await expect(arabic).toHaveAttribute("title", "Арабська");
  await arabic.click();
  await expect(page.locator("nav")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("h2")).toHaveText("الإعدادات");
});
