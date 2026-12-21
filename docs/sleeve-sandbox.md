# Sleeve sandbox

`/sleeve` lets a reader give two to ten scored assets hypothetical whole-number
weights and see what the editorial scores, themes, and risks add up to. It uses no
prices, returns, or correlations, and the page says so above the controls.

## Rules

- Only assets with editorial scores can be added. An unscored asset in a link or in
  the saved list is named in a notice and left out. Its weight is not handed to the
  other assets, so the reader sees the gap and decides.
- Results appear only when there are at least two assets, each has at least 1%, and
  the weights total exactly 100%. Otherwise the page says what is missing.
- While the weights are an equal split, adding or removing an asset keeps them equal.
  Once a reader changes a weight, the others never move on their own.
- Each weighted score is the sum of score times weight, divided by 100, and rounded
  to one decimal. The composite is the plain average of the three before rounding.
- Theme shares count each asset under its primary theme only, so they total 100%.
- The review line counts assets with an `Asset.research` record. It implies nothing
  about the others beyond "not reviewed".
- Combined risks are the risks already written in each asset's research, ordered by
  weight. Nothing is generated or ranked by likelihood.

## Links

`/sleeve?symbols=NVDA&symbols=BTC&w=60-40`. `symbols` matches `/compare`, and `w`
lists the weights in the same order. Without `w` the weights start equal. Unknown,
repeated, or extra symbols and unusable weights produce a notice. Unfinished sleeves
are kept in the URL as they are.

`lib/linked-view.ts` keeps the page and the URL in step for both this page and the
research desk. Adding, removing, or splitting pushes a history entry; typing a weight
replaces the current one after a short pause.

## Export

CSV and JSON files hold one row per asset and a weighted total. They carry the export
disclaimer, name the weights `hypothetical_weight_pct`, and contain no prices.

## Progressive enhancement

The page is prerendered with an empty sleeve and disabled controls. Without
JavaScript it says so and links to `/compare`, which works without it.

## Tests

`tests/sleeve.test.cjs` covers the rules, links, and export. `tests/browser/sleeve.spec.ts`
covers building, sharing, and restoring a sleeve at 320 and 1440px, saved assets,
exports, page overflow at 320, 768, 1001, and 1440px, and JavaScript turned off.
