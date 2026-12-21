const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const { mkdtempSync, rmSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const path = require("node:path");
const { test } = require("node:test");
const load = require("./load-ts.cjs");
const { checkCatalog, toSnippet, validate } = require("../tools/record-review.cjs");

const { RESEARCH_ASSETS } = load("lib/research-assets.ts");
const TODAY = "2026-12-22";
const tool = path.resolve(__dirname, "../tools/record-review.cjs");
// Fixtures only: none of these is a real review, and none belongs in the catalog.
const source = { title: "Fixture filing", url: "https://filings.fixture.dev/2026/10-k.htm" };
const reviewRecord = {
  reviewedBy: "Fixture Person", reviewedAt: "2026-12-01", sources: [source],
  scoreRationale: { upside: "Fixture upside reason.", safety: "Fixture safety reason.", aiExposure: "Fixture exposure reason." },
};
const revisionRecord = {
  date: "2026-12-01", revisedBy: "Fixture Person", summary: "Fixture change.", sources: [source],
  scoreChanges: { safety: { from: 7, to: 7.5 } },
};
const review = { kind: "review", symbol: "NVDA", ...reviewRecord };
const revision = { kind: "revision", symbol: "NVDA", ...revisionRecord };
const check = (entry) => validate(entry, { assets: RESEARCH_ASSETS, today: TODAY });
const rejects = (entry, message, label) => assert.ok(check(entry).errors.some((error) => message.test(error)), `${label ?? message}: ${JSON.stringify(check(entry).errors)}`);

test("complete reviews and revisions pass without warnings", () => {
  for (const entry of [review, revision, { ...revision, scoreChanges: undefined }, { ...review, reviewedAt: TODAY }]) assert.deepEqual(check(entry), { errors: [], warnings: [] });
  for (const score of [0, 10]) assert.deepEqual(check({ ...revision, scoreChanges: { upside: { from: 5, to: score } } }).errors, []);
});

test("empty and placeholder names, summaries, titles and rationales are rejected", () => {
  for (const value of [undefined, null, "", "   ", 4, "TBD", "todo", "N/A", "Reviewer", "your name", "John Doe", "<name>", "[reviewer]", "---", "xxx"]) {
    rejects({ ...review, reviewedBy: value }, /^reviewedBy /, String(value));
    rejects({ ...revision, revisedBy: value }, /^revisedBy /, String(value));
    rejects({ ...revision, summary: value }, /^summary /, String(value));
    rejects({ ...review, sources: [{ ...source, title: value }] }, /^sources\[0\]\.title /, String(value));
  }
  for (const name of ["Test Kitchen Research", "Ana Name", "Nadia Author-Smith"]) assert.deepEqual(check({ ...review, reviewedBy: name }).errors, [], name);
});

test("malformed, impossible and future dates are rejected", () => {
  for (const value of [undefined, "", "2026-2-1", "01/12/2026", "2026-02-30", "2026-13-01", "2026-12-01T00:00:00Z", 20261201]) {
    rejects({ ...review, reviewedAt: value }, /^reviewedAt must be a real date/, String(value));
    rejects({ ...revision, date: value }, /^date must be a real date/, String(value));
  }
  rejects({ ...review, reviewedAt: "2026-12-23" }, /^reviewedAt is in the future/);
  rejects({ ...revision, date: "2027-01-01" }, /^date is in the future/);
});

test("sources must be specific HTTPS documents", () => {
  for (const sources of [undefined, [], "https://filings.fixture.dev/a", {}]) rejects({ ...review, sources }, /^sources needs at least one/, JSON.stringify(sources));
  rejects({ ...review, sources: ["https://filings.fixture.dev/a"] }, /^sources\[0\] must have/);
  for (const url of [undefined, "", "http://filings.fixture.dev/10-k", "filings.fixture.dev", "ftp://filings.fixture.dev/a", "javascript:alert(1)"]) rejects({ ...review, sources: [{ ...source, url }] }, /must be a full https/, String(url));
  for (const url of ["https://filings.fixture.dev", "https://filings.fixture.dev/", "https://filings.fixture.dev/#top"]) rejects({ ...review, sources: [source, { ...source, url }] }, /^sources\[1\]\.url is a homepage/, url);
  for (const url of ["https://example.com/filing", "https://www.example.org/a", "https://site.test/a", "https://localhost/a"]) rejects({ ...review, sources: [{ ...source, url }] }, /placeholder address/, url);
  rejects({ ...review, sources: [{ ...source, url: "https://user:pass@filings.fixture.dev/a" }] }, /must not contain credentials/);
  for (const url of ["https://filings.fixture.dev/en", "https://filings.fixture.dev/en-us/", "https://filings.fixture.dev/index.html"]) {
    const result = check({ ...review, sources: [{ ...source, url }] });
    assert.deepEqual(result.errors, [], url);
    assert.match(result.warnings.join(), /looks like a landing page/, url);
  }
  assert.deepEqual(check({ ...review, sources: [{ ...source, url: "https://filings.fixture.dev/?doc=10-k" }] }), { errors: [], warnings: [] });
});

test("a review needs a rationale for each of the three scores", () => {
  for (const factor of ["upside", "safety", "aiExposure"]) {
    rejects({ ...review, scoreRationale: { ...review.scoreRationale, [factor]: " " } }, new RegExp(`^scoreRationale\\.${factor} is missing`));
    rejects({ ...review, scoreRationale: { ...review.scoreRationale, [factor]: "TBD" } }, new RegExp(`^scoreRationale\\.${factor} is a placeholder`));
  }
  assert.equal(check({ ...review, scoreRationale: undefined }).errors.length, 3);
  rejects({ ...review, scoreRationale: { ...review.scoreRationale, ai: "Fixture." } }, /^scoreRationale\.ai is not a score/);
});

test("score changes must be real moves between 0 and 10", () => {
  for (const change of [{ from: -0.1, to: 5 }, { from: 5, to: 10.1 }, { from: "7", to: 8 }, { from: 7 }, { from: NaN, to: 8 }, null, 8]) rejects({ ...revision, scoreChanges: { safety: change } }, /^scoreChanges\.safety needs from and to/, JSON.stringify(change));
  rejects({ ...revision, scoreChanges: { safety: { from: 7, to: 7 } } }, /does not change the score/);
  rejects({ ...revision, scoreChanges: { quality: { from: 7, to: 8 } } }, /^scoreChanges\.quality is not a score/);
  rejects({ ...revision, scoreChanges: {} }, /^scoreChanges must name at least one/);
});

test("unknown kinds, fields and unscored or misspelled symbols are rejected", () => {
  for (const entry of [null, [], "review", {}, { ...review, kind: "note" }, { ...review, kind: "constructor" }]) rejects(entry, /^kind must be/, JSON.stringify(entry));
  rejects({ ...review, reviewer: "Fixture Person" }, /^reviewer is not a review field/);
  rejects({ ...revision, scoreRationale: review.scoreRationale }, /^scoreRationale is not a revision field/);
  for (const symbol of ["nvda", "GEV", "NOPE", undefined]) rejects({ ...review, symbol }, /^symbol must be a scored asset/, String(symbol));
});

test("the snippet reproduces the entry exactly and escapes its text", () => {
  const record = { ...reviewRecord, reviewedBy: 'Fixture "Q" Person', scoreRationale: { ...review.scoreRationale, safety: "Line one\nC:\\path `${x}`" } };
  assert.deepEqual(new Function(`return {${toSnippet({ ...review, ...record })}}`)(), { research: record });
  assert.deepEqual(new Function(`return [${toSnippet(revision)}]`)(), [revisionRecord]);
});

test("the catalog check covers recorded entries and their order", () => {
  const older = { ...revisionRecord, date: "2026-11-01" };
  assert.deepEqual(checkCatalog([{ symbol: "NVDA", research: reviewRecord, revisions: [revisionRecord, older] }], TODAY), { errors: [], warnings: [], reviews: 1, revisions: 2 });
  assert.deepEqual(checkCatalog([{ symbol: "NVDA", revisions: [older, revisionRecord] }], TODAY).errors, ["NVDA revisions[1]: revisions must run newest first."]);
  assert.match(checkCatalog([{ symbol: "NVDA", research: { ...reviewRecord, reviewedBy: "TBD" } }], TODAY).errors.join(), /^NVDA review: reviewedBy is a placeholder/);
});

test("every review and revision recorded in the real catalog passes the same rules", () => {
  assert.deepEqual(checkCatalog(RESEARCH_ASSETS, new Date().toISOString().slice(0, 10)).errors, []);
});

test("the command prints a snippet only for a valid file and never fills anything in", () => {
  const directory = mkdtempSync(path.join(tmpdir(), "goldirham-review-"));
  const run = (...args) => spawnSync(process.execPath, [tool, ...args], { encoding: "utf8", windowsHide: true });
  const file = (name, content) => {
    writeFileSync(path.join(directory, name), content);
    return path.join(directory, name);
  };
  try {
    const valid = run(file("valid.json", "\uFEFF" + JSON.stringify(review)));
    assert.equal(valid.status, 0, valid.stderr);
    assert.equal(valid.stdout.trimEnd(), toSnippet(review));
    assert.match(valid.stderr, /does not check that the sources support the claims/);
    const incomplete = run(file("incomplete.json", JSON.stringify({ kind: "review", symbol: "NVDA" })));
    assert.equal(incomplete.status, 1);
    assert.equal(incomplete.stdout, "");
    for (const field of ["reviewedBy", "reviewedAt", "sources", "scoreRationale.upside"]) assert.ok(incomplete.stderr.includes(`Error: ${field}`), field);
    const broken = run(file("broken.json", "{"));
    assert.deepEqual([broken.status, broken.stdout, broken.stderr.trim()], [1, "", "Error: the file could not be read as JSON."]);
    const usage = run();
    assert.equal(usage.status, 1);
    assert.match(usage.stderr, /^Usage:/);
    const catalog = run("--check");
    assert.equal(catalog.status, 0, catalog.stderr);
    assert.match(catalog.stdout, /^Checked \d+ reviews and \d+ revisions across 26 scored assets\./);
  } finally {
    rmSync(directory, { recursive: true });
  }
});
