const assert = require("node:assert/strict");
const { test } = require("node:test");
const load = require("./load-ts.cjs");

const sleeve = load("lib/sleeve.ts");
const { addHolding, equalSplit, parseSleeve, parseWeight, removeHolding, sleeveCatalog, sleeveFromSaved, sleeveHref, sleeveProblem, summarizeSleeve, totalWeight, MAX_SLEEVE_ASSETS } = sleeve;
const { EXPORT_DISCLAIMER, sleeveRows, toCsv, toJson } = load("lib/export.ts");
const { ASSETS } = load("lib/assets.ts");

const { scored, unscored } = sleeveCatalog(ASSETS);
const scoredSymbols = new Set(scored.map((asset) => asset.symbol));
const unscoredSymbols = new Set(unscored);
const parse = (query) => parseSleeve(new URLSearchParams(query), scoredSymbols, unscoredSymbols);
const asset = (symbol, category, [upside, safety, aiExposure], extra = {}) => ({ symbol, name: symbol, category, scores: { upside, safety, aiExposure }, risks: [`${symbol} risk`], review: { status: "unreviewed" }, ...extra });
const fixture = new Map([
  asset("A", "crypto", [9, 4, 2]),
  asset("B", "etf", [5, 8, 6], { review: { status: "reviewed", reviewedBy: "Test Reviewer", reviewedAt: "2026-01-02" } }),
  asset("C", "crypto", [8.5, 8.4, 0.1]),
].map((item) => [item.symbol, item]));

test("only the 26 scored assets can be weighed", () => {
  assert.equal(scored.length, 26);
  assert.equal(scored.length + unscored.length, ASSETS.length);
  assert.ok(scored.every((item) => item.scores && item.risks.length && !("article" in item)));
});

test("equal weights are whole numbers that total 100 at every size", () => {
  assert.deepEqual(equalSplit([]), []);
  assert.deepEqual(equalSplit(["A", "B", "C"]).map((holding) => holding.weight), [34, 33, 33]);
  for (let size = 1; size <= MAX_SLEEVE_ASSETS; size++) {
    const holdings = equalSplit(Array.from({ length: size }, (_, index) => `S${index}`));
    assert.equal(totalWeight(holdings), 100, String(size));
    assert.ok(holdings.every((holding) => Number.isInteger(holding.weight)), String(size));
  }
});

test("adding and removing keeps an equal split equal and never moves weights a reader chose", () => {
  let holdings = [];
  for (const symbol of ["A", "B", "C"]) holdings = addHolding(holdings, symbol);
  assert.deepEqual(holdings, equalSplit(["A", "B", "C"]));
  assert.deepEqual(removeHolding(holdings, "A"), equalSplit(["B", "C"]));
  const chosen = [{ symbol: "A", weight: 70 }, { symbol: "B", weight: 10 }];
  assert.deepEqual(addHolding(chosen, "C"), [...chosen, { symbol: "C", weight: 20 }]);
  assert.deepEqual(removeHolding(chosen, "A"), [{ symbol: "B", weight: 10 }]);
  assert.deepEqual(addHolding(chosen, "A"), chosen);
  const full = equalSplit(Array.from({ length: MAX_SLEEVE_ASSETS }, (_, index) => `S${index}`));
  assert.deepEqual(addHolding(full, "A"), full);
});

test("typed weights become whole percentages from 0 to 100", () => {
  for (const [text, weight] of [["", 0], ["40", 40], ["040", 40], ["abc", 0], ["-5", 5], ["100", 100], ["999", 100]]) assert.equal(parseWeight(text), weight, text);
});

test("a sleeve is scored only with two to ten assets, each weighted, totalling exactly 100", () => {
  assert.match(sleeveProblem([]), /at least two/);
  assert.match(sleeveProblem([{ symbol: "A", weight: 100 }]), /at least two/);
  assert.match(sleeveProblem([{ symbol: "A", weight: 100 }, { symbol: "B", weight: 0 }]), /^B has no weight/);
  assert.match(sleeveProblem([{ symbol: "A", weight: 60 }, { symbol: "B", weight: 30 }]), /add up to 90%\. Assign the other 10%/);
  assert.match(sleeveProblem([{ symbol: "A", weight: 60 }, { symbol: "B", weight: 41 }]), /add up to 101%\. Take off 1%/);
  assert.equal(sleeveProblem([{ symbol: "A", weight: 60 }, { symbol: "B", weight: 40 }]), null);
  assert.equal(summarizeSleeve([{ symbol: "A", weight: 60 }, { symbol: "B", weight: 30 }], fixture), null);
});

test("weighted scores, composite, themes and review count match a hand calculation", () => {
  // Upside 9·.25 + 5·.75 = 6.0; safety 4·.25 + 8·.75 = 7.0; AI 2·.25 + 6·.75 = 5.0; composite 6.0.
  const summary = summarizeSleeve([{ symbol: "A", weight: 25 }, { symbol: "B", weight: 75 }], fixture);
  assert.deepEqual(summary.scores, { upside: 6, safety: 7, aiExposure: 5 });
  assert.equal(summary.composite, 6);
  assert.equal(summary.reviewed, 1);
  assert.deepEqual(summary.byWeight.map((row) => row.symbol), ["B", "A"]);
  assert.deepEqual(summary.themes.map((theme) => [theme.slug, theme.weight]), [["ai-utilities", 0], ["ai-companies", 0], ["mega-stocks", 0], ["etf", 75], ["crypto", 25]]);
  // Safety 8·.5 + 8.4·.5 = 8.2; upside 5·.5 + 8.5·.5 = 6.75, which rounds up; AI 6·.5 + .1·.5 = 3.05, which rounds up.
  assert.deepEqual(summarizeSleeve([{ symbol: "B", weight: 50 }, { symbol: "C", weight: 50 }], fixture).scores, { upside: 6.8, safety: 8.2, aiExposure: 3.1 });
});

test("theme shares total 100 for any sleeve of real assets", () => {
  const real = new Map(scored.map((item) => [item.symbol, item]));
  for (let start = 0; start + MAX_SLEEVE_ASSETS <= scored.length; start++) {
    const summary = summarizeSleeve(equalSplit(scored.slice(start, start + MAX_SLEEVE_ASSETS).map((item) => item.symbol)), real);
    assert.equal(summary.themes.length, 5);
    assert.equal(summary.themes.reduce((sum, theme) => sum + theme.weight, 0), 100);
  }
});

test("a sleeve link restores the same assets, order and weights, including unfinished ones", () => {
  for (const holdings of [[], [{ symbol: "NVDA", weight: 60 }, { symbol: "BTC", weight: 40 }], [{ symbol: "NVDA", weight: 5 }, { symbol: "CEG", weight: 0 }]]) {
    const href = sleeveHref({ holdings });
    const result = parse(href.split("?")[1] ?? "");
    assert.deepEqual(result, { view: { holdings }, excluded: [], adjusted: false }, href);
  }
  assert.equal(sleeveHref({ holdings: [{ symbol: "NVDA", weight: 60 }, { symbol: "BTC", weight: 40 }] }), "/sleeve?symbols=NVDA&symbols=BTC&w=60-40");
});

test("unscored assets in a link are named and left out without handing their weight to the others", () => {
  const symbol = unscored[0];
  const result = parse(`symbols=NVDA&symbols=${symbol}&symbols=BTC&w=50-30-20`);
  assert.deepEqual(result.excluded, [symbol]);
  assert.equal(result.adjusted, false);
  assert.deepEqual(result.view.holdings, [{ symbol: "NVDA", weight: 50 }, { symbol: "BTC", weight: 20 }]);
  assert.match(sleeveProblem(result.view.holdings), /add up to 70%/);
});

test("unusable link values are reported; symbols without weights start equal", () => {
  assert.deepEqual(parse("symbols=nvda,btc"), { view: { holdings: equalSplit(["NVDA", "BTC"]) }, excluded: [], adjusted: false });
  for (const query of ["symbols=NVDA&symbols=NOPE", "symbols=NVDA&symbols=NVDA", "symbols=NVDA&symbols=BTC&w=50", "symbols=NVDA&symbols=BTC&w=50-101", "symbols=NVDA&symbols=BTC&w=1.5-98.5", "w=50-50"]) assert.equal(parse(query).adjusted, true, query);
  const all = scored.map((item) => `symbols=${item.symbol}`).join("&");
  assert.equal(parse(all).view.holdings.length, MAX_SLEEVE_ASSETS);
  assert.equal(parse(all).adjusted, true);
});

test("saved assets load in order with unscored ones listed and at most ten used", () => {
  assert.deepEqual(sleeveFromSaved(["BTC", unscored[0], "NVDA"], scoredSymbols), { holdings: equalSplit(["BTC", "NVDA"]), unscored: [unscored[0]], overLimit: [] });
  const many = sleeveFromSaved([...scoredSymbols], scoredSymbols);
  assert.equal(many.holdings.length, MAX_SLEEVE_ASSETS);
  assert.equal(many.overLimit.length, scored.length - MAX_SLEEVE_ASSETS);
  assert.deepEqual(sleeveFromSaved([], scoredSymbols).holdings, []);
});

test("sleeve exports carry the disclaimer, hypothetical weights, review status and no prices", () => {
  const summary = summarizeSleeve([{ symbol: "A", weight: 25 }, { symbol: "B", weight: 75 }], new Map([...fixture, ["A", { ...fixture.get("A"), risks: ["=HYPERLINK(1)"] }]]));
  const rows = sleeveRows(summary);
  assert.deepEqual(rows.map((row) => [row.row, row.symbol, row.hypothetical_weight_pct, row.composite, row.review_status, row.reviewed_by]), [
    ["asset", "A", 25, 5, "unreviewed", null],
    ["asset", "B", 75, 6.3, "reviewed", "Test Reviewer"],
    ["weighted total", null, 100, 6, "1 of 2 assets reviewed", null],
  ]);
  assert.ok(Object.keys(rows[0]).every((column) => !/price|change/.test(column)));
  const csv = toCsv(rows);
  assert.ok(csv.startsWith("# " + EXPORT_DISCLAIMER));
  assert.ok(csv.includes("'=HYPERLINK(1)"));
  assert.equal(JSON.parse(toJson(rows)).disclaimer, EXPORT_DISCLAIMER);
});
