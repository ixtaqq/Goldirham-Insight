const assert = require("node:assert/strict");
const { test } = require("node:test");
const load = require("./load-ts.cjs");

const { parseCompareQueue, toggleCompare } = load("lib/compare-queue.ts");
const { comparisonHref, MAX_COMPARISON_ASSETS } = load("lib/compare-links.ts");
const { resolveComparison } = load("lib/compare.ts");

test("the compare queue keeps order, removes on a second press, and stops at three", () => {
  let queue = [];
  for (const symbol of ["NVDA", "BTC", "ABBN.SW"]) queue = toggleCompare(queue, symbol);
  assert.deepEqual(queue, ["NVDA", "BTC", "ABBN.SW"]);
  assert.equal(queue.length, MAX_COMPARISON_ASSETS);
  assert.deepEqual(toggleCompare(queue, "CEG"), ["NVDA", "BTC", "ABBN.SW"]);
  queue = toggleCompare(queue, "BTC");
  assert.deepEqual(queue, ["NVDA", "ABBN.SW"]);
  assert.deepEqual(toggleCompare(queue, "BTC"), ["NVDA", "ABBN.SW", "BTC"]);
});

test("a stored compare queue ignores malformed values, duplicates and excess symbols", () => {
  for (const raw of [null, "", "not json", "{}", "3"]) assert.deepEqual(parseCompareQueue(raw), []);
  assert.deepEqual(parseCompareQueue('["NVDA", 4, "", "NVDA", "BTC", "CEG", "MSFT"]'), ["NVDA", "BTC", "CEG"]);
});

test("the tray link opens the queued assets in order on the comparison page", () => {
  const queue = ["NVDA", "ABBN.SW", "BTC"];
  const url = new URL(comparisonHref(queue), "https://example.test");
  assert.equal(url.pathname, "/compare");
  assert.deepEqual(resolveComparison(url.searchParams.getAll("symbols")).assets.map((asset) => asset.symbol), queue);
});
