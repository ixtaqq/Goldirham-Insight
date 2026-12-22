<div align="center">

<img src="app/icon.svg" alt="" width="56" height="56" />

# Goldirham Insight

**Research on the AI build-out that shows where every number comes from**

[![Quality checks](https://github.com/ixtaqq/Goldirham-Insight/actions/workflows/ci.yml/badge.svg)](https://github.com/ixtaqq/Goldirham-Insight/actions/workflows/ci.yml)
[![Latest release](https://img.shields.io/github/v/release/ixtaqq/Goldirham-Insight?label=release&color=black)](https://github.com/ixtaqq/Goldirham-Insight/releases/latest)
![Next.js 16](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)

[**Open the live site**](https://goldirham-insight.vercel.app) · [Run it locally](#run-it-locally) · [Documentation](#documentation) · [Changelog](CHANGELOG.md)

<br />

<a href="https://goldirham-insight.vercel.app"><img src="docs/images/home.webp" alt="The Goldirham Insight home page: a scale model of five slabs where 26 scored assets stand as towers among empty plots. The tallest, Constellation Energy, is brass, and a card beside it shows its scores, a hatched price labeled Simulated, and a Not reviewed mark." width="880" /></a>

</div>

Goldirham Insight covers 234 stocks, funds, and crypto assets, with the AI build-out at its center: the power grid, the chips, and the software that runs on them. Twenty-six assets have a written thesis and scores for upside, safety, and AI exposure. The rest are reference entries, and the site says so.

Every price names its source, and every thesis says whether a person has reviewed it. None has been reviewed yet, so all 26 are marked **Not reviewed**.

> [!IMPORTANT]
> This is an educational project, not financial advice. Scores are editorial opinions, and some prices are simulated. See the [disclaimer](#disclaimer).

## Contents

- [Observed or simulated](#observed-or-simulated)
- [A tour of the site](#a-tour-of-the-site)
- [How assets are scored](#how-assets-are-scored)
- [What the catalog covers](#what-the-catalog-covers)
- [Where the data comes from](#where-the-data-comes-from)
- [Run it locally](#run-it-locally)
- [Tests and CI](#tests-and-ci)
- [How it is built](#how-it-is-built)
- [Documentation](#documentation)
- [Disclaimer](#disclaimer)

## Observed or simulated

Free market data has gaps, and the site fills them with simulation. You can tell the two apart before you read a label.

<table>
  <tr><th width="50%">Observed</th><th width="50%">Simulated</th></tr>
  <tr>
    <td valign="top"><img src="docs/images/chart-observed.webp" alt="Bitcoin price history labeled CoinGecko, drawn on a dollar axis" /></td>
    <td valign="top"><img src="docs/images/chart-simulated.webp" alt="NVIDIA price history labeled Simulated, with the word Simulated printed across the chart and a percent axis" /></td>
  </tr>
  <tr>
    <td valign="top">Prices print solid, with the provider's name. Asset pages add the time of the quote in UTC.</td>
    <td valign="top">Prices sit on diagonal hatching. Charts are overprinted and plot percent change, so they never imply a real price.</td>
  </tr>
</table>

## A tour of the site

### The scale model

The home page draws the catalog as an architect's model. Each theme is a slab, each asset has a plot, and a scored asset stands as a tower as tall as its score. The 208 assets without scores are empty plots, so you can see how much research is missing. Switch from the average to upside, safety, or AI exposure and the towers move to their new heights.

### Research desk

The model and the list below it are one view, so a choice in either changes both. Search by company or ticker, filter by theme, and rank by any score, or set your own blend by weighting all three. The URL holds your search, filters, and ranking, so a link reopens the same view. Pick up to three assets as you browse, and the tray at the bottom opens them side by side.

<img src="docs/images/research-desk.webp" alt="The research desk filtered to the 26 scored assets, with score columns down the list and NVIDIA, Constellation Energy, and Bitcoin waiting in the comparison tray" />

### Asset pages

Each scored asset has its thesis, scores, risks, price chart, and research record on one page. Reference entries show their details with scores marked as pending.

<img src="docs/images/asset-page.webp" alt="The Bitcoin page: a CoinGecko price with its UTC observation time, three towers for its scores of 8, 6, and 3, and the start of its thesis" />

### Comparison

[Compare up to three assets](https://goldirham-insight.vercel.app/compare?symbols=NVDA&symbols=CEG&symbols=BTC) on scores, thesis, risks, and review status. A sensitivity check runs all 215 weightings of the three scores and shows who leads in each, so you can see how much the ranking depends on your priorities.

<img src="docs/images/compare.webp" alt="NVIDIA, Constellation Energy, and Bitcoin compared: three groups of towers, one for each score, with the highest in brass" />

### Sleeve sandbox

[Give two to ten scored assets hypothetical weights](https://goldirham-insight.vercel.app/sleeve?symbols=NVDA&symbols=CEG&symbols=BTC&symbols=SMH&w=40-25-20-15) and see the weighted scores, how concentrated the mix is by theme, and the risks you would be combining. It uses no prices or returns, and a high safety score there does not mean a mix is diversified.

<img src="docs/images/sleeve.webp" alt="A hypothetical four-asset sleeve: its weights, then three towers for the weighted scores beside bars for theme concentration" />

### Also on the site

| Tool | What it does |
| --- | --- |
| **Largest moves** | Ranks the day's biggest price changes, from observed quotes only. |
| **[Feed status](https://goldirham-insight.vercel.app/status)** | Lists each quote's source and age, and why any of them is simulated. It knows NYSE holidays and early closes, so a closed market is not reported as a fault. |
| **Watchlist** | Saves assets in your browser. Nothing is sent to a server. Export the list as a file to move it to another device. |
| **Filters** | Narrow the desk to [scored assets](https://goldirham-insight.vercel.app/?scored=1#markets), Tier 1, your watchlist, or live quotes. |
| **Search** | Press <kbd>/</kbd> on any page to jump to an asset. |
| **Export** | Downloads the desk, a comparison, or a sleeve as CSV or JSON, with sources and the disclaimer included. |
| **Research revisions** | Records changes to a thesis on its page and in an [RSS feed](https://goldirham-insight.vercel.app/revisions.xml). Readers can opt in to a browser notice for saved assets. No revisions are recorded yet. |
| **Share previews** | Generates a link image for every asset and comparison. They show scores and review status, never prices. |

## How assets are scored

Every scored asset is rated from 0 to 10 on the same three questions.

| Score | Question | What it weighs |
| --- | --- | --- |
| **Upside** | What could go right? | Return potential if the thesis plays out, and the catalysts that could get it there |
| **Safety** | What could go wrong? | Balance-sheet strength, resilience of the business model, and behavior in drawdowns |
| **AI exposure** | How deep is the connection? | How closely the asset is tied to the AI build-out |

The scores are editorial opinions. An asset becomes **Reviewed** only when its record names the reviewer, the date, the supporting sources, and a reason for each of the three scores. The project does not invent reviewers, dates, or citations to fill that gap.

The other 208 assets read **Scores pending research** and rank after the scored ones.

## What the catalog covers

| Theme | Assets | Focus |
| --- | ---: | --- |
| **AI Utilities** | 53 | Power producers, utilities, grid equipment, and data-center infrastructure |
| **AI Companies** | 53 | AI platforms, GPUs, foundries, memory, networking, and software |
| **Mega Stocks** | 51 | Large global companies |
| **AI & Growth ETFs** | 52 | Growth, technology, chip, AI, robotics, and infrastructure funds |
| **Crypto** | 51 | Digital assets, excluding stablecoins and tokenized funds |

The themes add up to more than 234 because an asset can belong to several. Most entries come from a [reference list dated 12 October 2026](docs/catalog-2026-10-12.md). Its market caps keep that date and are labeled unverified, and its ETFs are not ranked by assets under management. Logos are stored locally, with the source of each one [on record](public/logos/sources.json).

## Where the data comes from

```mermaid
flowchart TB
    page["Page asks for the assets on screen"] --> api["/api/quotes"]
    api -->|Crypto| cg["CoinGecko"]
    api -->|US-listed stocks and ETFs| fh["Finnhub"]
    api -->|International listings| sim["Simulated price<br/>hatched and labeled"]
    cg -->|valid quote| obs["Observed price<br/>provider and UTC time"]
    fh -->|valid quote| obs
    cg -.->|unavailable| sim
    fh -.->|unavailable or no key| sim
```

| Data | Source | If it is unavailable |
| --- | --- | --- |
| Crypto quotes and charts | [CoinGecko](https://www.coingecko.com/) | Labeled simulation |
| US-listed stock and ETF quotes | [Finnhub](https://finnhub.io/), with an optional key | Labeled simulation |
| Stock and ETF charts | Always simulated | |

- **International listings are simulated** because showing a local-currency price as US dollars would be wrong.
- **Reference entries without a live quote** start from a $100 placeholder, which is not an observed price.
- **If updates stop,** the page keeps the last prices, marks them stale, and retries.
- **Failure logs** hold only structured fields such as provider and reason. They never include raw errors, request URLs, credentials, or response bodies.

<details>
<summary><b>Polling, caching, and provider limits</b></summary>

<br />

| Setting | Value |
| --- | --- |
| Quote polling | 6 seconds after the previous request finishes; paused while the tab is hidden |
| Provider timeout | 5 seconds |
| Successful quote cache | 60 seconds |
| Chart cache, including failures | 30 seconds |
| Failed quote retry | 10 seconds for stocks, 12 seconds for crypto |
| Attempts per rolling minute | 5 to CoinGecko, 30 to Finnhub |
| Attempts per rolling second | 5 per provider |
| Pending requests | 32 |
| Cache entries | 128 |

These limits apply to each server process, not across instances. All pages share one CoinGecko request for the 51 crypto assets. The 145 eligible stocks and ETFs take turns within the Finnhub limit, longest-waiting first, so the whole catalog is live about five minutes after a server starts. Each keeps its last observed quote, with its real observation time, for up to 15 minutes.

[Quality and provenance](docs/quality-and-provenance.md) explains the reasoning and how to diagnose fallbacks. To summarize exported logs, run `npm run market:health -- logs.ndjson`.

</details>

## Run it locally

You need Node.js 22 and npm. No API keys are required.

```bash
git clone https://github.com/ixtaqq/Goldirham-Insight.git
cd Goldirham-Insight
npm ci
npm run dev
```

Then open http://localhost:3000.

Crypto prices work without a key. For live stock quotes, copy [`.env.example`](.env.example) to `.env.local` and add a Finnhub key. Both variables are optional.

| Variable | Purpose |
| --- | --- |
| `FINNHUB_API_KEY` | Live quotes for US-listed stocks and ETFs |
| `COINGECKO_API_KEY` | A CoinGecko **Demo** key. Pro keys use a different host and are not supported. |

> [!WARNING]
> Keep both keys on the server. Never put either one in a `NEXT_PUBLIC_` variable, which would ship it to every visitor.

<details>
<summary><b>Notes for Windows</b></summary>

<br />

- If PowerShell blocks scripts, use `npm.cmd` in place of `npm`.
- If you move the checkout, run `npm ci` again. The local `fast-glob` adapter is a junction that keeps pointing at the old path, and lint then fails with `Cannot find module 'fast-glob'`.

</details>

## Tests and CI

| Command | What it checks |
| --- | --- |
| `npm run lint` | ESLint with the Next.js rules |
| `npm run typecheck` | TypeScript in strict mode. Unit tests do not check types, so run both. |
| `npm test` | Market adapters, API routes, catalog provenance, and ranking and comparison logic, with mocked providers |
| `npm run research:record -- --check` | Recorded reviews and revisions, against the provenance rules |
| `npm run build` | The production build, which the next two commands need |
| `npm run test:smoke` | Every content route, its disclosures, and its share metadata on a production server |
| `npm run test:browser` | Search, filters, comparisons, charts, polling, and mobile layouts in Chromium |

Install the test browser once with `npx playwright install chromium`. Set `PLAYWRIGHT_SKIP_BROWSER_GC=1` to keep other cached browsers.

[GitHub Actions](.github/workflows/ci.yml) runs the suite on every push and pull request. A separate job audits all dependencies and also runs every Monday, so the badge above can turn red when a new high-severity advisory is published, even if the code has not changed.

## How it is built

[Next.js 16](https://nextjs.org/) App Router, React 19, strict TypeScript, and Tailwind CSS 4, hosted on Vercel. Charts use [TradingView Lightweight Charts](https://github.com/tradingview/lightweight-charts), and tests use the Node test runner and Playwright.

The interface follows a design system called [Scale model](DESIGN.md). Height is always a score, brass marks the asset in focus, and green and red are reserved for price direction. Fonts are bundled, so builds never depend on a font service. It supports Safari 16.4+, Chrome 111+, and Firefox 128+.

```text
app/              Pages, API routes, and share images
components/       Scale model, research desk, charts, and the live quote provider
lib/              Catalog, scoring and comparison logic, and market adapters
public/logos/     Asset logos and their source records
tests/            Unit and smoke tests, with the Playwright suite in tests/browser
tools/            Catalog importer, logo downloader, log summarizer, and review checker
docs/             Guides, decisions, and past reviews
```

## Documentation

| Guide | Read it to |
| --- | --- |
| [Quality and provenance](docs/quality-and-provenance.md) | Record a review, or find out why a price is simulated |
| [Research tools](docs/research-tools.md) | Understand the watchlist, filters, feed status, export, and revisions |
| [Shareable views](docs/shareable-views.md) | Build links to a filtered desk or a custom blend |
| [Asset comparison](docs/asset-comparison.md) | See how comparisons and the tray work |
| [Sleeve sandbox](docs/sleeve-sandbox.md) | Check the weighting rules, link format, and limits |
| [Share previews](docs/share-previews.md) | Work on the generated link images |
| [Design system](DESIGN.md) | Change the interface without breaking its meaning |
| [Catalog reference](docs/catalog-2026-10-12.md) | Look up the original lists and their source notes |
| [Data decisions](docs/data-decisions-m4.md) | Weigh proposed data vendors. Nothing in it is approved yet. |
| [Dependency advisory](docs/security/dependency-advisory.md) | Review past security fixes and the remaining limitation |

## Disclaimer

Goldirham Insight is an educational research and demonstration project. **Nothing here is financial advice**, a recommendation, or an offer to buy or sell any security or digital asset. Scores and theses are editorial opinions for illustration, and prices may be simulated where live feeds are unavailable. Always do your own research and consult a licensed advisor before investing.

<sub>Screenshots were taken in December 2026 without a Finnhub key, so the stock prices in them are simulated. Company names and logos belong to their owners.</sub>

© 2026 Goldirham Insight
