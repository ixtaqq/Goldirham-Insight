# Design system: Scale model

Goldirham Insight draws its research as an architect's model. Every theme is a slab, every
asset has a plot, and a scored asset stands as a tower whose height is its score. An asset
nobody has scored is an empty plot. The gaps in the research are as visible as the research.

The owner chose this direction on 22 December 2026. It replaces the black-and-white
"Specimen & Seal" system and keeps its rule that a figure shows what it is before anyone
reads its label.

## What each mark means

| Mark | Meaning | Implementation |
| --- | --- | --- |
| Tower height | An editorial score, from a zero base: an 8 is twice as tall as a 4 | `--h` in `ScaleTower.tsx` |
| Dotted frame | Where a score of 10 would reach | `.tower-frame` |
| Empty plot | No score yet | `.plots`, or `ScoreTower` with `score={null}` |
| Brass tower | On home, the selected asset. In Compare and on a theme page, the highest. On an asset or sleeve page, the one shown | `.tower[data-lead]` |
| Solid figure | Observed quote (CoinGecko, Finnhub) | `.quote-figure` |
| Hatched figure | Simulated price; never market data | `.quote-figure[data-source="simulated"]` |
| "Simulated" overprint | Simulated price history | `.chart-canvas[data-source="simulated"]` |
| Dashed circle | Thesis not reviewed | `.research-status[data-review="unreviewed"]` |
| Solid seal | Reviewed: named reviewer, date, sources, three rationales | `.research-status[data-review="reviewed"]` |

Only show the solid seal for a record that meets the `Asset.research` rules in `AGENTS.md`.
Where a tower stands on its slab means nothing. `SPOTS` in `lib/scale-model.ts` was arranged
by eye so that no tower hides another's ticker.

A tower never stands alone as information: its number is always in the text beside it, or in
the link's accessible name.

## Colour

Tokens are hex values in `app/globals.css`. There is one light theme, whatever the visitor's
system setting.

| Role | Tokens |
| --- | --- |
| Ground, a fixed gradient lit from the top right | `--ground-high`, `--ground-low` |
| Raised and sunken surfaces | `--paper-raised`, `--paper-sunken` |
| Text | `--ink`, `--ink-2`, `--ink-3` (lowest measured contrast 5.15:1) |
| Lines | `--rule`, `--rule-strong` |
| Model | `--slab`, `--slab-edge`, `--plot`, `--tower-top`, `--tower-left`, `--tower-right` |
| Attention | `--brass-top`, `--brass-left`, `--brass-right`, `--brass-ink` |
| Price direction | `--gain`, `--gain-tint`, `--loss`, `--loss-tint` |

- Brass means "this one". It never means good, and it is not a decoration.
- Green and red mean price direction and nothing else. Scores are never tinted good or bad.
- Every tower takes light from the same side: white top, light left face, dark right face.
- `lib/share-image.tsx` repeats the model colours because generated images cannot read CSS.

## Type

Mona Sans sets everything, including tickers and figures. There is no monospace face.

- Headings use the wider cut (`font-stretch` 108–112%) at weight 560–650. Body text is 450.
- Scale: `--text-micro` 13px (the floor for functional text), `--text-meta` 14, `--text-ui` 15,
  `--text-body` 16, `--text-lead` 18. `.display` runs from 34 to 50px.
- Tracking never goes tighter than -0.03em.
- Leave `tabular-nums` off. Mona Sans swaps in slashed zeros and slab ones with it, which read
  as code. Columns of scores are right-aligned with one decimal instead.
- No small labels above headings, and no numbered sections.

## Layout

- `.container-x` is 1280px plus `--gutter`. The header is `--header-h`.
- White panels are for the thing being worked on: the selected asset, the scores, a form, a
  chart, a table. Everything else sits on the ground, separated by hairlines. Never put a
  panel inside a panel.
- `AssetList` shows assets as aligned rows, so a column of scores reads straight down. It has
  three layouts: stacked to 680px, two columns to 1119px, and a table from 1120px.
- Size the list with media queries, not container queries. With `container-type` on the list,
  Chromium sometimes left rows without a box after a re-render on a slow processor (9 of 12
  throttled runs, none after the change), and the assets vanished.
- One-column grids declare `minmax(0, 1fr)` so unbroken text cannot widen the page.
- Anything that loads late reserves its height, so links to `#markets` do not shift.
- Up to 1000px wide, the slabs become a sideways scroller that follows the selected tower.

## Motion

One moment is authored: on arrival, the towers rise from left to right across the model
(950ms, spread over 620ms). They settle without overshooting, because a tower that is too tall
shows a wrong score, however briefly. After that, motion only reports a change of state.

- **Changing the score** resizes every tower from its current height (750ms, spread over
  180ms). A second choice mid-move carries on from there.
- **Filtering** sinks the towers that do not match. Their plots stay.
- **Re-ordering** slides the rows to their new places together (420ms). There is no stagger,
  because readers do this often. Lists over 30 rows are redrawn in place.
- **Observed prices** flash on a real move. Simulated prices never do.
- `--h` is a registered property, so one animated number drives every face of a tower.
- With `prefers-reduced-motion`, nothing moves: towers stand at their height, rows and the
  scroller jump, and only colour changes ease.

## Interaction

- Every tower is a link. A mouse shows an asset on hover and opens it on click. On touch, the
  first tap shows it and the second opens it. Arrow keys walk the towers, which take a single
  tab stop.
- The model and the research desk are one view with one URL. A choice in either changes both.
- Without JavaScript the towers stand at the average score and their links work.
