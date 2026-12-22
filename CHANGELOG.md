# Changelog

Notable changes to Goldirham Insight. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [1.1.0] - 2026-12-22

### Changed

- The site has a new design. The home page opens on a scale model of the catalog: each theme is a slab, each asset has a plot, and the 26 scored assets stand as towers whose height is their score. The other 208 are empty plots. The model and the research desk share one view and one link, and the towers can be explored by mouse, touch, or arrow keys.
- The research desk, theme pages, and related assets are aligned rows, so scores can be compared straight down the list. Rows slide to their new places when the ranking changes.
- Asset, comparison, sleeve, and theme pages draw scores as towers, against a frame that marks 10. Share images do the same.
- The home page is shorter. The scrolling quote band, featured card, and repeated score explanations are gone, and one section explains the scores and marks.
- Feed status counts the reasons quotes are simulated, and its table scrolls in place.
- Type is Mona Sans throughout, replacing Manrope and JetBrains Mono.

### Fixed

- The example of an observed price on the home page no longer shows a made-up Bitcoin price beside CoinGecko's name.
- The "Simulated" overprint on simulated charts has a fallback for Safari 16.4 to 17.3, which ignores the syntax it relied on.

## [1.0.3] - 2026-12-22

### Added

- A "Scored only" filter on the research desk shows the 26 assets with editorial scores. It has a shareable link, `/?scored=1#markets`.
- Research cards have a Compare button. Up to three assets wait in a tray at the bottom of the page, which opens them on `/compare`. The queue lasts for the browser tab.
- `/sleeve` is a sandbox for giving two to ten scored assets hypothetical weights that total 100%. It shows weighted scores, theme concentration, how many assets are reviewed, and their risks, with a shareable link and CSV and JSON export. Unscored assets are left out and named.
- `npm run research:record` checks a human review or revision against the provenance rules and prints it as TypeScript to paste in. It fills in nothing.

### Changed

- Quote polls re-filter the research desk only when the live-quotes filter is on.
- Node 22 is declared in `package.json` and `.nvmrc`, matching CI. Vercel reads the `package.json` field over its project setting, so production moves from Node 24 to Node 22.

### Fixed

- Stocks whose Finnhub request keeps failing no longer hold the front of the queue and starve the rest of the catalog. The rotation now orders stocks by when they were last requested, not when they were last observed.
- Crypto prices far below a cent keep their significant digits: HTX reads $0.000001298 instead of $0.000001. A price under $0.0000005 used to round to zero, which made the browser reject the whole quote update. The chart's price axis uses matching precision.
- White logos, including Visa's, no longer disappear on a white tile. All 15 use a dark tile on the site and on share images, and share images no longer stretch wide logos.
- Assets without a thesis say "Not assessed" under "Why it wins" and in comparisons instead of showing an empty list.
- Opening Feed status from another page waits for the full set of quotes instead of briefly reporting on the few assets the previous page had loaded.
- An asset page's price is hatched as simulated until its first quote arrives, because the prerendered figure is a seed price.
- Clearing this site's browser storage in one tab updates saved assets in other open tabs.
- Downloaded exports are released a second after the click, so a slow browser can finish reading them.
- Unknown theme pages and unknown assets' share images return 404 without rendering on demand.

### Security

- The production Content Security Policy no longer allows scripts, styles, images, fonts, frames or connections from Vercel Toolbar hosts. Preview deployments still do.
- Cleared one critical and eight moderate `npm audit` findings (`cross-spawn`, `semver`, `minimatch` through `typescript-eslint`). Only `semver`, moderate, is also in the production dependency tree, through Next's optional image library `sharp`; the rest is development tooling. See [the advisory record](docs/security/dependency-advisory.md).

## [1.0.2] - 2026-11-24

### Fixed

- Stock quotes no longer fall back to simulation because Finnhub rejects requests with HTTP 429. Finnhub allows 30 calls a second per account, and each server instance used to send up to 30 quote requests at once when it started. Each instance now starts at most five a second. Right after a server starts, the first poll shows 5 live stock quotes instead of 30, and all 145 are live within about four and a half minutes.

## [1.0.1] - 2026-11-23

### Fixed

- Feed status no longer marks every stock "Older than expected. Possibly a trading halt" for the first 30 minutes of a NYSE session. Until a stock's first trade of the day arrives, its last price reads "Market just opened. Last price is the previous close."

### Changed

- Simulated price history is drawn as percent change from its first point instead of on a dollar axis. A simulated path ends at a static seed price, which could contradict the observed price in the page header (NVDA showed $125.53 above a chart ending at $178.00). Charts of observed CoinGecko history keep the dollar axis.
- "Today's largest moves" states how many observed quotes it ranks, for example "Ranked across 111 observed quotes of 234 assets." Finnhub quotes rotate through the catalog over about four minutes after a server starts, so the ranking covers part of the catalog until the rotation completes.

## [1.0.0] - 2026-11-09

First tagged release: the version in production before 1.0.1, at commit `54effd8`.

[1.1.0]: https://github.com/ixtaqq/Goldirham-Insight/compare/v1.0.3...v1.1.0
[1.0.3]: https://github.com/ixtaqq/Goldirham-Insight/compare/v1.0.2...v1.0.3
[1.0.2]: https://github.com/ixtaqq/Goldirham-Insight/compare/v1.0.1...v1.0.2
[1.0.1]: https://github.com/ixtaqq/Goldirham-Insight/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/ixtaqq/Goldirham-Insight/releases/tag/v1.0.0
