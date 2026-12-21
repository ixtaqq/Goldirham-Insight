# Milestone 4 data decisions

Status: **proposed, nothing approved or built.** Vendor pages read on 22 December 2026.
Prices and terms are the vendors' own unless marked otherwise. This is a reading of
published terms, not legal advice; confirm in writing before paying or publishing.

The deciding factor is display rights, not price per call. Goldirham is a public
website, and every free or personal stock plan reviewed here is for private use.

## 0. Existing exposure: Finnhub quotes on the live site

[Finnhub's terms](https://finnhub.io/terms-of-service) say not to "redistribute or share
access to data" without its written approval, and that listed plans are for personal use unless
stated otherwise. The production site shows Finnhub quotes to anyone. This predates
Milestone 4 and none of the options below change it.

- **A. Ask Finnhub for written approval** and file the answer. No cost to ask.
- **B. Remove `FINNHUB_API_KEY` from production** until there is an answer. Stocks then
  show labelled simulated prices. No code change, reversible by restoring the key.
- **C. Replace Finnhub** with a vendor licensed for display (section 1).

Recommendation: A now, and B while waiting if you want no exposure.

CoinGecko is a smaller question. Its Demo plan
[does not include commercial rights](https://support.coingecko.com/hc/en-us/articles/16760512207257-What-Are-the-Differences-Between-Commercial-and-Custom-Licenses)
and its [API terms](https://www.coingecko.com/en/api_terms) ask for a prominent attribution
line. The site names CoinGecko beside prices and links to it in the footer. Its terms page
blocked a direct read, so the wording here comes from search extracts and needs checking.

## 1. End-of-day history for US stocks and ETFs

Today: 145 US-listed stocks and ETFs draw simulated percent-change charts.

| Vendor | Free tier | Public display | Cheapest plan with display |
| --- | --- | --- | --- |
| [Twelve Data](https://twelvedata.com/pricing-business) | 8 credits a minute, 800 a day, evaluation only | Business plans allow display in external apps and websites | Venture, $149 a month ($124 billed annually). Its add-on list also has US equities external distribution from $2,400 a year and end-of-day external distribution at a custom price |
| [Tiingo](https://www.tiingo.com/products/end-of-day-stock-price-data) | 500 symbols a month, 50 requests an hour, 1,000 a day (third-party figures) | Redistribution package | $250 a month for startups, $500 for enterprise |
| [Massive, formerly Polygon](https://massive.com/business) | 5 calls a minute, 2 years (third-party figures) | Individual plans are [personal, non-commercial, no publishing](https://massive.com/legal/market-data-terms-of-service) | Stocks Business, $2,499 a month |

**Provenance UX if approved:** a solid line with "Twelve Data · daily close · through
19 Dec 2026", the date of the last bar, and no intraday range. If the vendor fails, the
chart goes back to the hatched "Simulated" version. One request per symbol per day after
the close is at most 145 credits, well inside any plan.

Recommendation: **defer.** The cheapest confirmed route is $1,488 a year before add-ons,
for charts on a demo. If you want it anyway, choose Twelve Data, and get its answer on
whether Venture alone covers end-of-day display before subscribing.

## 2. Percent-change overlay on `/compare`

Needs no new vendor for crypto, which already has observed CoinGecko history.

- **A. Observed series only (recommended).** Each line starts at 0% on the first shared
  date and has its own badge, such as "BTC · CoinGecko". Assets without observed history
  are named under the chart as not drawn. It draws nothing for stocks until section 1 is approved.
- **B. Observed and simulated on one chart**, with solid and hatched lines and a badge on
  each. It allows any comparison, but a reader can still judge a real line against an
  invented one, which is what the provenance rules try to prevent.

Cost: $0 in new fees. It uses up to three chart requests per comparison, from a budget of
five CoinGecko requests a minute per server process, shared with quotes. The form, table,
and exports keep working without JavaScript; the chart is an addition below them.

Recommendation: **approve A**, limited to comparisons with at least two crypto assets for now.

## 3. International quotes, FX, and a shared cache

Three separate choices. 38 listings on 19 exchanges have no USD feed.

**Quotes.** [Twelve Data lists](https://twelvedata.com/exchanges) Korea, Taiwan, Saudi Arabia,
Shanghai, and Hong Kong from its Venture plan, mostly as end-of-day. It says prices
outside the US need extra approval for commercial use.
[EODHD](https://eodhd.com/financial-apis/terms-conditions) starts at $19.99 a month, but its
personal terms prohibit displaying the data; commercial prices were not on the page read.
Recommendation: **defer**, and decide it together with section 1, since one Twelve Data
contract could cover both.

**FX.** [Frankfurter](https://frankfurter.dev/) is free, needs no key, allows commercial
use of its blended rates, and lists TWD, SAR, AED, KRW, INR, and BRL. The
[ECB](https://www.ecb.europa.eu/services/using-our-site/disclaimer/html/index.en.html) allows
free reuse with attribution. A simpler option needs neither: print the
price in its own currency, such as "CHF 58.20 · close 19 Dec". Recommendation: **native
currency, no conversion.** A converted price is a figure no exchange published.

**Shared cache.** Quotes are cached per server process, so each process spends its own
provider budget. [Upstash Redis](https://upstash.com/pricing/redis) is free up to 256 MB and
500,000 commands a month, then $0.20 per 100,000. It adds a stateful service, a
credential, and stored provider data, which the provider's terms must allow.
Recommendation: **defer** until production logs show `market_data_fallback` with
`reason: "rate-limit"` often enough to matter. That has not been measured.

## Decisions needed

| # | Decision | Recommendation | New monthly cost |
| --- | --- | --- | --- |
| 0 | Finnhub display rights | Ask for written approval | $0 |
| 1 | US end-of-day history | Defer | $0 (from $149 if approved) |
| 2 | Overlay on `/compare` | Approve, observed series only | $0 |
| 3a | International quotes | Defer, decide with 1 | $0 |
| 3b | FX | Native currency, no conversion | $0 |
| 3c | Shared cache | Defer until measured | $0 |
