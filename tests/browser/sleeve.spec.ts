import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

test.beforeEach(async ({ context }) => {
  await context.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== "http://127.0.0.1:3101") await route.abort("blockedbyclient");
    else if (url.pathname === "/api/quotes") await route.fulfill({ json: { quotes: [] } });
    else await route.continue();
  });
});

const weight = (page: Page, symbol: string) => page.getByLabel(`${symbol} weight in percent`);
const results = (page: Page) => page.getByRole("region", { name: "What it adds up to" });
const add = async (page: Page, symbol: string) => {
  await page.getByLabel("Add a scored asset").selectOption(symbol);
  await page.getByRole("button", { name: "Add asset" }).click();
};

for (const width of [1440, 320]) {
  test(`build, reweigh, share and restore a sleeve at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/sleeve");
    await expect(page.getByText("An educational sandbox, not financial advice.")).toBeVisible();
    await expect(page.getByLabel("Add a scored asset").locator("option")).toHaveCount(27);
    await add(page, "NVDA");
    await expect(page.getByRole("status")).toContainText("Add at least two scored assets");
    await add(page, "BTC");
    await expect(page).toHaveURL("/sleeve?symbols=NVDA&symbols=BTC&w=50-50");
    await expect(results(page)).toContainText("0 of 2 assets reviewed");

    await weight(page, "NVDA").fill("75");
    await expect(page.getByRole("status")).toContainText("Weights add up to 125%. Take off 25%");
    await expect(results(page)).toHaveCount(0);
    await weight(page, "BTC").fill("25");
    const scores = page.getByRole("region", { name: "Weighted scores" });
    await expect(scores.locator(".score-value > span:first-child")).toHaveText(await weighted(page, { NVDA: 75, BTC: 25 }));
    await expect(page.getByRole("region", { name: "Theme concentration" }).locator("dd")).toHaveText(["0%", "75%", "0%", "0%", "25%"]);
    await expect(page.getByRole("region", { name: "Combined risks" })).toContainText("Largest positionNVDA at 75%");
    await expect(page).toHaveURL("/sleeve?symbols=NVDA&symbols=BTC&w=75-25");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    await page.reload();
    await expect(weight(page, "NVDA")).toHaveValue("75");
    await page.getByRole("button", { name: "Remove BTC" }).click();
    await expect(page.getByLabel("Add a scored asset")).toBeFocused();
    await expect(page).toHaveURL("/sleeve?symbols=NVDA&w=75");
    await page.goBack();
    await expect(weight(page, "BTC")).toHaveValue("25");
    await expect(results(page)).toBeVisible();
  });
}

/** The expected averages, from the scores each asset page prints. */
async function weighted(page: Page, weights: Record<string, number>) {
  const totals = [0, 0, 0];
  for (const [symbol, share] of Object.entries(weights)) {
    const html = await (await page.request.get(`/asset/${symbol}`)).text();
    const values = [...html.matchAll(/<dd class="score-value"><span>([\d.]+)<\/span>/g)].slice(0, 3).map((match) => Number(match[1]));
    expect(values, symbol).toHaveLength(3);
    values.forEach((value, index) => { totals[index] += Math.round(value * 10) * share; });
  }
  return totals.map((total) => (Math.round(total / 100) / 10).toFixed(1));
}

test("saved assets load with equal weights and unscored ones are named and left out", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("goldirham:watchlist", JSON.stringify(["BTC", "ABBN.SW", "NVDA", "CEG"])));
  await page.goto("/sleeve");
  await page.getByRole("button", { name: "Load saved assets" }).click();
  await expect(page.getByText("Loaded 3 of 4 saved assets with equal weights. ABBN.SW has no editorial scores, so it is left out of the sleeve.")).toBeVisible();
  await expect(page).toHaveURL("/sleeve?symbols=BTC&symbols=NVDA&symbols=CEG&w=34-33-33");
  await expect(results(page)).toContainText("0 of 3 assets reviewed");
});

test("a link with an unscored asset says so and waits for the missing weight", async ({ page }) => {
  await page.goto("/sleeve?symbols=NVDA&symbols=ABBN.SW&symbols=BTC&w=50-30-20");
  await expect(page.getByText("ABBN.SW has no editorial scores, so it is left out of the sleeve. Its weight was not given to the other assets.")).toBeVisible();
  await expect(page.getByText("Weights add up to 70%. Assign the other 30% to see the weighted scores.")).toBeVisible();
  await expect(results(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Split equally" }).click();
  await expect(results(page)).toBeVisible();
});

test("the header holds a scrollbar and wider letters at its narrowest desktop width", async ({ page }) => {
  await page.setViewportSize({ width: 1001, height: 800 });
  await page.goto("/sleeve");
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  await expect(nav.getByRole("link", { name: "Sleeve" })).toHaveAttribute("aria-current", "page");
  // A classic scrollbar takes up to 17px, and some systems draw the same text wider.
  await page.addStyleTag({ content: "body { width: calc(100vw - 17px); } .nav-links { letter-spacing: 0.4px; }" });
  const { spill, overlap, search } = await nav.evaluate((element) => {
    const box = (selector: string) => element.querySelector(selector)!.getBoundingClientRect();
    return {
      spill: box(".nav-actions").right - (element.getBoundingClientRect().right - parseFloat(getComputedStyle(element).paddingRight)),
      overlap: box(".nav-links").right - box(".nav-actions").left,
      search: box(".nav-search").width,
    };
  });
  expect(spill).toBeLessThanOrEqual(0.5);
  expect(overlap).toBeLessThanOrEqual(0);
  expect(search).toBeGreaterThanOrEqual(110);
});

test("ten assets fit every width, the eleventh is refused, and exports carry the disclaimer", async ({ page }) => {
  await page.goto("/sleeve");
  const symbols = await page.getByLabel("Add a scored asset").locator("option").evaluateAll((options) => options.slice(1, 11).map((option) => (option as HTMLOptionElement).value));
  await page.goto("/sleeve?" + symbols.map((symbol) => "symbols=" + symbol).join("&"));
  await expect(page.getByRole("list", { name: "Assets in this sleeve" }).locator(".sleeve-row")).toHaveCount(10);
  await expect(page.getByRole("button", { name: "Add asset" })).toBeDisabled();
  for (const width of [320, 768, 1001, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `page fits at ${width}px`).toBe(true);
  }
  for (const [name, type] of [["Export CSV", "csv"], ["Export JSON", "json"]]) {
    const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name }).click()]);
    expect(file.suggestedFilename()).toBe(`goldirham-hypothetical-sleeve.${type}`);
    const text = await readFile(await file.path(), "utf8");
    expect(text).toContain("not financial advice");
    expect(text).toContain("0 of 10 assets reviewed");
    expect(text).not.toMatch(/price_|change_pct/);
  }
});

test("without JavaScript the sandbox explains itself and points to the comparison page", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL: "http://127.0.0.1:3101" });
  const page = await context.newPage();
  await page.goto("/sleeve");
  // Playwright's text search skips noscript, so this one is found by its element.
  const notice = page.locator("noscript .notice");
  await expect(notice).toBeVisible();
  await expect(notice).toContainText("This sandbox needs JavaScript.");
  await expect(page.getByRole("button", { name: "Add asset" })).toBeDisabled();
  await context.close();
});
