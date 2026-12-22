import { test, expect, type Page } from "@playwright/test";

const SCORES = {
  NVDA: { upside: 8, safety: 7.5, ai: 10 },
  CEG: { upside: 7.5, safety: 9, ai: 10 },
  BTC: { upside: 8, safety: 6, ai: 3 },
};

test.beforeEach(async ({ page }) => {
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== "http://127.0.0.1:3101") await route.abort("blockedbyclient");
    else if (url.pathname === "/api/quotes") await route.fulfill({ json: { quotes: [{ symbol: "BTC", price: 65432.1, change: 32.1, changePct: 0.05, currency: "USD", source: "coingecko", updatedAt: 1791504000000 }] } });
    else await route.continue();
  });
});

const model = (page: Page) => page.getByRole("group", { name: "Scale model of 26 scored assets" });
const tower = (page: Page, symbol: string) => model(page).locator(`[data-symbol="${symbol}"]`);
const card = (page: Page) => page.getByRole("complementary", { name: "Selected asset" });
const heightButton = (page: Page, name: string) => page.getByRole("group", { name: "Tower height" }).getByRole("button", { name, exact: true });

/** The height a reader sees, measured from the drawn left face. */
const drawnHeight = (page: Page, symbol: string) => tower(page, symbol).locator(".tower-left").evaluate((face) => new DOMMatrix(getComputedStyle(face).transform).d);

for (const [label, key] of [["Upside", "upside"], ["Safety", "safety"], ["AI exposure", "ai"]] as const) {
  test(`tower heights are proportional to ${label.toLowerCase()} from a zero base`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await heightButton(page, label).click();
    await expect(heightButton(page, label)).toHaveAttribute("aria-pressed", "true");
    const nvda = await drawnHeight(page, "NVDA");
    expect(nvda).toBeGreaterThan(0);
    for (const symbol of ["CEG", "BTC"] as const) {
      expect(await drawnHeight(page, symbol) / nvda).toBeCloseTo(SCORES[symbol][key] / SCORES.NVDA[key], 2);
    }
  });
}

test("the model and the desk show one shared view", async ({ page }) => {
  await page.goto("/");
  await heightButton(page, "Safety").click();
  const desk = page.getByRole("region", { name: "Find your next conviction." });
  await expect(desk.getByRole("button", { name: "Safest", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(desk.locator("a.asset-card").first()).toHaveAttribute("href", "/asset/NEE");
  await expect(card(page).getByRole("heading", { name: "NextEra Energy" })).toBeVisible();
  await expect(page).toHaveURL(/\?rank=safety#markets$/);

  await model(page).getByRole("button", { name: "Show only Crypto" }).press("Enter");
  await expect(desk.getByRole("button", { name: "Crypto", exact: false })).toHaveAttribute("aria-pressed", "true");
  await expect(desk.getByRole("status")).toHaveText("51 assets to explore");
  await expect(tower(page, "NVDA")).toHaveAttribute("aria-hidden", "true");
  await expect(tower(page, "NVDA")).toHaveAttribute("tabindex", "-1");
  await expect.poll(() => drawnHeight(page, "NVDA")).toBeCloseTo(0, 5);
  await expect(card(page).getByText("ranks", { exact: false }).or(card(page).getByText("highest", { exact: false }))).toBeVisible();

  await page.goBack();
  await expect(desk.getByRole("status")).toHaveText("234 assets to explore");
  await expect.poll(() => drawnHeight(page, "NVDA")).toBeGreaterThan(50);
});

test("a view with no scored asset says why every plot is empty", async ({ page }) => {
  await page.goto("/?q=ABBN.SW#markets");
  await expect(card(page)).toHaveText("No scored asset matches this view, so every plot is empty. The desk below lists what does.");
  await expect(page.getByRole("region", { name: "Find your next conviction." }).locator("a.asset-card")).toHaveCount(1);
});

test("arrow keys walk the towers and Enter opens the selected asset", async ({ page }) => {
  await page.goto("/");
  await expect(heightButton(page, "Average")).toBeEnabled();
  await tower(page, "CEG").focus();
  await expect(card(page).getByRole("heading", { name: "Constellation Energy" })).toBeVisible();
  await page.keyboard.press("ArrowRight");
  const next = await page.evaluate(() => (document.activeElement as HTMLElement).dataset.symbol!);
  expect(next).not.toBe("CEG");
  await expect(tower(page, next)).toHaveAttribute("data-lead", "true");
  await expect(model(page).locator(".tower-link[tabindex='0']")).toHaveCount(1);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(`/asset/${next}`);
});

test("a mouse over a tower shows that asset without opening it", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(heightButton(page, "Average")).toBeEnabled();
  await tower(page, "SOL").locator(".tower-top path").hover();
  await expect(card(page).getByRole("heading", { name: "Solana" })).toBeVisible();
  await expect(page).toHaveURL("/");
  await tower(page, "SOL").locator(".tower-top path").click();
  await expect(page).toHaveURL("/asset/SOL");
});

test("the opening text and the selected asset never cover a theme name or ticker", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const covered = () => page.evaluate(() => {
    const covers = [...document.querySelectorAll(".stage-card, .stage-intro h1, .stage-lede, .stage .segmented")].map((element) => element.getBoundingClientRect());
    return [...document.querySelectorAll(".city text")].filter((text) => {
      const box = text.getBoundingClientRect();
      return covers.some((cover) => box.right > cover.left && box.left < cover.right && box.bottom > cover.top && box.top < cover.bottom);
    }).map((text) => text.textContent);
  });
  await page.goto("/");
  for (const width of [1001, 1120, 1279, 1280, 1366, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const measure of ["Average", "Upside", "Safety", "AI exposure"]) {
      await heightButton(page, measure).click();
      await expect(heightButton(page, measure)).toHaveAttribute("aria-pressed", "true");
      expect(await covered(), `${measure} at ${width}px`).toEqual([]);
    }
    // The longest name makes the tallest card.
    await tower(page, "ICLN").focus();
    await expect(card(page).getByRole("heading", { name: "iShares Global Clean Energy" })).toBeVisible();
    expect(await covered(), `ICLN selected at ${width}px`).toEqual([]);
  }
});

test.describe("on a touch screen", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("the first tap selects a tower and the second opens it", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(heightButton(page, "Average")).toBeEnabled();
    await tower(page, "AES").locator(".tower-top path").tap();
    await expect(card(page).getByRole("heading", { name: "AES Corporation" })).toBeVisible();
    await expect(page).toHaveURL("/");
    await tower(page, "AES").locator(".tower-top path").tap();
    await expect(page).toHaveURL("/asset/AES");
  });

  test("a selected tower in another theme is brought into view", async ({ page }) => {
    await page.goto("/?rank=safety&category=crypto");
    await expect(card(page).getByRole("heading", { name: "Bitcoin" })).toBeVisible();
    await expect.poll(() => tower(page, "BTC").evaluate((element) => {
      const box = element.getBoundingClientRect();
      return box.left >= 0 && box.right <= innerWidth;
    })).toBe(true);
  });
});

test("towers rise on arrival, and a change made mid-move settles on the last choice", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const link = tower(page, "BTC");
  expect(await link.evaluate((element) => getComputedStyle(element).animationName)).toBe("tower-rise");
  await expect.poll(() => link.evaluate((element) => element.getAnimations().length)).toBe(0);
  await heightButton(page, "AI exposure").click();
  await expect.poll(() => link.evaluate((element) => element.getAnimations().length)).toBeGreaterThan(0);
  await heightButton(page, "Upside").click();
  await expect.poll(async () => (await drawnHeight(page, "BTC")) / (await drawnHeight(page, "NVDA"))).toBeCloseTo(1, 2);
});

test("reduced motion shows every tower at its height at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const link = tower(page, "BTC");
  expect(await link.evaluate((element) => { const style = getComputedStyle(element); return [style.animationName, style.transitionDuration]; })).toEqual(["none", "0s"]);
  await heightButton(page, "AI exposure").click();
  await expect(heightButton(page, "AI exposure")).toHaveAttribute("aria-pressed", "true");
  expect((await drawnHeight(page, "BTC")) / (await drawnHeight(page, "NVDA"))).toBeCloseTo(0.3, 2);
  expect(await page.evaluate(() => document.getAnimations().map((animation) => (animation as CSSTransition).transitionProperty).filter((property) => !/color/.test(property)))).toEqual([]);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the towers stand and link to their research", async ({ page }) => {
    await page.goto("/");
    await expect(model(page).locator("a.tower-link")).toHaveCount(26);
    await expect(tower(page, "NVDA")).toHaveAttribute("href", "/asset/NVDA");
    await expect(tower(page, "NVDA")).toHaveAttribute("aria-label", "NVIDIA (NVDA): average 8.5, upside 8.0, safety 7.5, AI exposure 10.0");
    await expect(card(page).getByText("Not reviewed", { exact: true })).toBeVisible();
  });
});
