import { expect, test, type Page } from "@playwright/test";

test.beforeEach(async ({ context }) => {
  await context.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== "http://127.0.0.1:3101") await route.abort("blockedbyclient");
    else if (url.pathname === "/api/quotes") await route.fulfill({ json: { quotes: [] } });
    else await route.continue();
  });
});

const tray = (page: Page) => page.getByRole("complementary", { name: "Comparison tray" });
const toggle = (page: Page, symbol: string) => page.locator("#markets").getByRole("button", { name: `Compare ${symbol}`, exact: true });
const pageFits = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

for (const width of [1440, 320]) {
  test(`queue assets from cards, stop at three, remove one and compare at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/?scored=1#markets");
    await expect(tray(page)).toHaveCount(0);
    for (const symbol of ["NVDA", "BTC", "CEG"]) await toggle(page, symbol).click();
    await expect(page).toHaveURL("/?scored=1#markets");
    await expect(tray(page).getByRole("listitem")).toHaveText(["NVDA", "BTC", "CEG"]);
    await expect(toggle(page, "NVDA")).toHaveAttribute("aria-pressed", "true");
    await expect(toggle(page, "MSFT")).toBeDisabled();

    await tray(page).getByRole("button", { name: "Remove BTC from comparison" }).click();
    await expect(tray(page).getByRole("link", { name: "Compare (2)" })).toBeFocused();
    await expect(toggle(page, "BTC")).toHaveAttribute("aria-pressed", "false");
    await toggle(page, "MSFT").click();
    await page.reload();
    await expect(tray(page).getByRole("listitem")).toHaveText(["NVDA", "CEG", "MSFT"]);

    await tray(page).getByRole("link", { name: "Compare (3)" }).click();
    await expect(page).toHaveURL("/compare?symbols=NVDA&symbols=CEG&symbols=MSFT");
    await expect(page.getByLabel("Asset 2", { exact: true })).toHaveValue("CEG");
    await expect(tray(page)).toHaveCount(0);
  });
}

test("the tray stays in view while scrolling, never covers the footer, and leaves when emptied", async ({ page }) => {
  await page.goto("/?scored=1#markets");
  for (const symbol of ["NVDA", "BTC", "CEG"]) await toggle(page, symbol).click();
  for (const width of [320, 768, 1001, 1440]) {
    await page.setViewportSize({ width, height: 700 });
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await expect(tray(page)).toBeInViewport({ ratio: 1 });
    expect(await pageFits(page), `page fits at ${width}px`).toBe(true);
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
    await expect.poll(() => page.evaluate(() => {
      const footer = document.querySelector(".site-footer")!.getBoundingClientRect();
      const bar = document.querySelector(".compare-tray")!.getBoundingClientRect();
      return bar.top - footer.bottom;
    }), `footer clear of the tray at ${width}px`).toBeGreaterThanOrEqual(-0.5);
  }
  for (const symbol of ["NVDA", "BTC", "CEG"]) await tray(page).getByRole("button", { name: `Remove ${symbol} from comparison` }).click();
  await expect(tray(page)).toHaveCount(0);
});

test("long tickers wrap in the tray without overlapping its controls", async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("goldirham:compare", JSON.stringify(["005930.KS", "2222.SR", "RELIANCE.NS"])));
  await page.goto("/");
  for (const width of [320, 768, 1001, 1440]) {
    await page.setViewportSize({ width, height: 700 });
    await expect(tray(page)).toBeInViewport({ ratio: 1 });
    expect(await pageFits(page), `page fits at ${width}px`).toBe(true);
    const overlaps = await tray(page).evaluate((bar) => {
      const boxes = [...bar.querySelectorAll(".compare-tray-count, .compare-pill, .btn")].map((item) => item.getBoundingClientRect());
      return boxes.flatMap((a, i) => boxes.slice(i + 1).filter((b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)).length;
    });
    expect(overlaps, `overlapping tray items at ${width}px`).toBe(0);
  }
});

test("compare toggles sit outside links and never cover a card's name or theme", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("a button")).toHaveCount(0);
  for (const width of [320, 768, 1001, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    const overlaps = await page.locator("#markets .asset-card-shell").evaluateAll((cards) => cards.filter((card) => {
      const actions = card.querySelector(".card-actions")!.getBoundingClientRect();
      const meta = card.querySelector(".card-meta")!;
      const name = document.createRange();
      name.selectNodeContents(card.querySelector(".card-name")!);
      const nameRight = Math.min(name.getBoundingClientRect().right, card.querySelector(".card-name")!.getBoundingClientRect().right - parseFloat(getComputedStyle(card.querySelector(".card-name")!).paddingRight));
      return nameRight > actions.left || meta.getBoundingClientRect().top < actions.bottom || meta.scrollWidth > meta.clientWidth;
    }).length);
    expect(overlaps, `cards with covered text at ${width}px`).toBe(0);
  }
});

test("clearing saved data in another tab keeps this tab's comparison", async ({ page, context }) => {
  await page.goto("/?scored=1#markets");
  await toggle(page, "NVDA").click();
  await page.locator("#markets").getByRole("button", { name: "Save BTC", exact: true }).click();
  const other = await context.newPage();
  await other.goto("/compare");
  await other.evaluate(() => localStorage.clear());
  await expect(page.locator("#markets").getByRole("button", { name: "Save BTC", exact: true })).toHaveAttribute("aria-pressed", "false");
  await expect(tray(page).getByRole("listitem")).toHaveText(["NVDA"]);
});

test("the tray holds its queue when browser storage is blocked", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, "sessionStorage", { get() { throw new DOMException("blocked", "SecurityError"); } }));
  await page.goto("/?scored=1#markets");
  await toggle(page, "NVDA").click();
  await expect(tray(page).getByRole("link", { name: "Compare (1)" })).toBeVisible();
});
