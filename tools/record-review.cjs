const { readFileSync } = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const FACTORS = ["upside", "safety", "aiExposure"];
const FIELDS = {
  review: ["kind", "symbol", "reviewedBy", "reviewedAt", "sources", "scoreRationale"],
  revision: ["kind", "symbol", "date", "revisedBy", "summary", "sources", "scoreChanges"],
};
// Whole-value matches only, so a real name or sentence that contains one of these words still passes.
const PLACEHOLDER = /^(?:tbd|tba|todo|fixme|n\/?a|none|null|undefined|unknown|anonymous|placeholder|example|sample|test|tester|testing|name|your name|full name|reviewer|the reviewer|editor|the editor|author|admin|user|someone|staff|team|john doe|jane doe|lorem ipsum.*|x{2,}|[\W_]+|\[.*\]|<.*>|\{.*\})$/i;
const PLACEHOLDER_HOST = /(?:^|\.)(?:example\.(?:com|net|org)|example|test|invalid|localhost)$/;
const LANDING_PATH = /^\/(?:[a-z]{2}(?:-[a-z]{2})?|home|index\.\w+)\/?$/i;

const isObject = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value);

/** Checks one review or revision. Returns every problem found; an entry is usable only with no errors. */
function validate(entry, { assets, today }) {
  const errors = [];
  const warnings = [];
  if (!isObject(entry) || !Object.hasOwn(FIELDS, entry.kind)) return { errors: ['kind must be "review" or "revision".'], warnings };

  const text = (value, field) => {
    if (typeof value !== "string" || !value.trim()) errors.push(`${field} is missing.`);
    else if (PLACEHOLDER.test(value.trim())) errors.push(`${field} is a placeholder.`);
  };
  const date = (value, field) => {
    const parsed = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(value) : null;
    if (!parsed || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) errors.push(`${field} must be a real date written YYYY-MM-DD.`);
    else if (value > today) errors.push(`${field} is in the future (today is ${today} UTC).`);
  };

  for (const key of Object.keys(entry)) if (!FIELDS[entry.kind].includes(key)) errors.push(`${key} is not a ${entry.kind} field.`);
  const asset = assets.find((item) => item.symbol === entry.symbol);
  if (!asset) errors.push("symbol must be a scored asset in lib/research-assets.ts, written exactly as it is there.");

  if (entry.kind === "review") {
    text(entry.reviewedBy, "reviewedBy");
    date(entry.reviewedAt, "reviewedAt");
    const rationale = isObject(entry.scoreRationale) ? entry.scoreRationale : {};
    for (const factor of FACTORS) text(rationale[factor], `scoreRationale.${factor}`);
    for (const key of Object.keys(rationale)) if (!FACTORS.includes(key)) errors.push(`scoreRationale.${key} is not a score.`);
    if (asset?.research) warnings.push(`${asset.symbol} already has a review dated ${asset.research.reviewedAt}; this one replaces it.`);
  } else {
    text(entry.revisedBy, "revisedBy");
    date(entry.date, "date");
    text(entry.summary, "summary");
    if (entry.scoreChanges !== undefined && (!isObject(entry.scoreChanges) || !Object.keys(entry.scoreChanges).length)) errors.push("scoreChanges must name at least one score, or be left out.");
    for (const [factor, change] of Object.entries(isObject(entry.scoreChanges) ? entry.scoreChanges : {})) {
      const valid = (score) => typeof score === "number" && score >= 0 && score <= 10;
      if (!FACTORS.includes(factor)) errors.push(`scoreChanges.${factor} is not a score.`);
      else if (!isObject(change) || !valid(change.from) || !valid(change.to)) errors.push(`scoreChanges.${factor} needs from and to scores between 0 and 10.`);
      else if (change.from === change.to) errors.push(`scoreChanges.${factor} does not change the score.`);
    }
  }

  if (!Array.isArray(entry.sources) || !entry.sources.length) errors.push("sources needs at least one titled HTTPS link.");
  else entry.sources.forEach((source, index) => {
    const field = `sources[${index}]`;
    if (!isObject(source)) return errors.push(`${field} must have a title and a url.`);
    text(source.title, `${field}.title`);
    for (const key of Object.keys(source)) if (key !== "title" && key !== "url") errors.push(`${field}.${key} is not a source field.`);
    const url = typeof source.url === "string" && URL.canParse(source.url) ? new URL(source.url) : null;
    if (url?.protocol !== "https:") errors.push(`${field}.url must be a full https:// link.`);
    else if (url.username || url.password) errors.push(`${field}.url must not contain credentials.`);
    else if (PLACEHOLDER_HOST.test(url.hostname)) errors.push(`${field}.url is a placeholder address.`);
    else if (url.pathname === "/" && !url.search) errors.push(`${field}.url is a homepage; link the filing, report or page that supports the claim.`);
    else if (LANDING_PATH.test(url.pathname) && !url.search) warnings.push(`${field}.url looks like a landing page; link the document that supports the claim.`);
  });
  return { errors, warnings };
}

/** Re-checks every review and revision already in the catalog, including that revisions run newest first. */
function checkCatalog(assets, today) {
  const errors = [];
  const warnings = [];
  let reviews = 0;
  let revisions = 0;
  const collect = (label, entry) => {
    const result = validate(entry, { assets: assets.map(({ symbol }) => ({ symbol })), today });
    errors.push(...result.errors.map((message) => `${label}: ${message}`));
    warnings.push(...result.warnings.map((message) => `${label}: ${message}`));
  };
  for (const asset of assets) {
    if (asset.research) {
      reviews++;
      collect(`${asset.symbol} review`, { kind: "review", symbol: asset.symbol, ...asset.research });
    }
    (asset.revisions ?? []).forEach((revision, index, all) => {
      revisions++;
      collect(`${asset.symbol} revisions[${index}]`, { kind: "revision", symbol: asset.symbol, ...revision });
      if (index && revision.date > all[index - 1].date) errors.push(`${asset.symbol} revisions[${index}]: revisions must run newest first.`);
    });
  }
  return { errors, warnings, reviews, revisions };
}

function literal(value, indent) {
  const pad = "  ".repeat(indent);
  if (Array.isArray(value)) return `[\n${value.map((item) => `${pad}  ${literal(item, indent + 1)},\n`).join("")}${pad}]`;
  if (isObject(value)) return `{\n${Object.entries(value).map(([key, item]) => `${pad}  ${key}: ${literal(item, indent + 1)},\n`).join("")}${pad}}`;
  return JSON.stringify(value);
}

/** The entry as TypeScript for lib/research-assets.ts. Values are copied unchanged. */
function toSnippet(entry) {
  const record = Object.fromEntries(Object.entries(entry).filter(([key]) => key !== "kind" && key !== "symbol"));
  return entry.kind === "review" ? `    research: ${literal(record, 2)},` : `      ${literal(record, 3)},`;
}

const USAGE = `Usage:
  npm run research:record -- entry.json   Check a review or revision and print it as TypeScript
  npm run research:record -- --check      Check every review and revision in the catalog`;

async function main() {
  const args = process.argv.slice(2);
  if (args.length !== 1) {
    console.error(USAGE);
    process.exitCode = 1;
    return;
  }
  const { RESEARCH_ASSETS } = await import(pathToFileURL(path.resolve(__dirname, "../lib/research-assets.ts")));
  const today = new Date().toISOString().slice(0, 10);
  const report = ({ errors, warnings }) => {
    for (const message of warnings) console.error(`Warning: ${message}`);
    for (const message of errors) console.error(`Error: ${message}`);
    if (errors.length) process.exitCode = 1;
    return !errors.length;
  };

  if (args[0] === "--check") {
    const result = checkCatalog(RESEARCH_ASSETS, today);
    if (report(result)) console.log(`Checked ${result.reviews} reviews and ${result.revisions} revisions across ${RESEARCH_ASSETS.length} scored assets.`);
    return;
  }
  let entry;
  try {
    entry = JSON.parse(readFileSync(args[0], "utf8").replace(/^\uFEFF/, ""));
  } catch {
    console.error("Error: the file could not be read as JSON.");
    process.exitCode = 1;
    return;
  }
  if (!report(validate(entry, { assets: RESEARCH_ASSETS, today }))) return;
  const place = entry.kind === "review" ? "as its research property" : "as the first item of its revisions array";
  console.error(`Structure is valid. Add this to ${entry.symbol} in lib/research-assets.ts ${place}. This does not check that the sources support the claims.`);
  console.log(toSnippet(entry));
}

module.exports = { checkCatalog, toSnippet, validate };
if (require.main === module) void main();
