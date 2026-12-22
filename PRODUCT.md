# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Self-directed learners studying the AI build-out, reading in their own time and comparing a handful of assets before doing further research elsewhere. The owner confirmed this on 22 December 2026.

## Product Purpose

An educational research and demonstration site covering 234 stocks, funds, and crypto assets, with the AI build-out at its center. It helps a reader find an asset, understand the thesis and its risks, and compare assets on the same three questions. Success is a reader who can say what a score means, where a price came from, and whether anyone has reviewed the thesis.

## Positioning

Every figure shows what it is. Observed prices, simulated prices, unreviewed research, and missing assessments each look different before the reader reaches a label.

## Operating Context

Readers arrive at the home page or through shared links to an asset, a filtered desk, a comparison, or a sleeve. The research desk is the first thing on the home page. They move between the desk, asset pages, and comparisons, and can export CSV or JSON.

## Capabilities and Constraints

- 234 assets in 5 overlapping themes: AI Utilities 53, AI Companies 53, Mega Stocks 51, AI & Growth ETFs 52, Crypto 51.
- 26 assets have editorial scores from 0 to 10 for upside, safety, and AI exposure. The other 208 read "Scores pending research".
- Quotes come from CoinGecko (crypto) and Finnhub (US-listed stocks and ETFs, optional key). Everything else is simulated. Stock and ETF price history is always simulated.
- Simulated prices and charts must never pass for market data. Observed quotes name the provider and a UTC time. Simulated charts plot percent change.
- Observed and simulated series never share a chart without unmistakable labels on each series.
- Green and red mean price direction and nothing else.
- Share images show scores and review status, never prices.
- The home desk and the comparison form, table, and exports work without JavaScript.
- Pages respect reduced motion and never scroll sideways at 320, 768, 1001, or 1440 pixels.
- Supported browsers: Safari 16.4+, Chrome 111+, Firefox 128+.
- Terms in use: research desk, thesis, tier, blend, sleeve, observed, simulated, reviewed, not reviewed.

## Brand Commitments

- Name: Goldirham Insight.
- The owner retired the black-and-white "Specimen & Seal" look on 22 December 2026 in favor of a new identity.

## Evidence on Hand

- Real: catalog data in `lib/`, 26 written theses in `lib/research-assets.ts`, and local logos with recorded sources in `public/logos/`.
- Absent, never to be fabricated: named reviewers, review dates, citations, score rationales, dated revisions, testimonials, usage numbers, and performance records.

## Product Principles

1. Show what a figure is before asking anyone to trust it.
2. Say plainly what is missing.
3. Put the research first, and the price second.
4. Make assets easy to compare on the same terms.
5. Educate, and never advise.

## Accessibility & Inclusion

Text contrast is at least 4.5:1, everything works by keyboard, and no meaning depends on color alone.
