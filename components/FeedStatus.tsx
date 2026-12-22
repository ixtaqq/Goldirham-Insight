"use client";

import { useState, type CSSProperties } from "react";
import Link from "next/link";
import { describeFreshness, FALLBACK_LABEL, formatAge, summarizeFeed } from "@/lib/feed-status";
import { formatQuoteTime } from "@/lib/quote-time";
import type { Quote, QuoteFallback } from "@/lib/types";
import { sourceLabel } from "@/lib/utils";
import { useMarket } from "./LiveMarketProvider";
import { Segmented } from "./Segmented";

const FILTERS = [
  { id: "all", label: "All quotes", matches: () => true },
  { id: "observed", label: "Observed", matches: (quote: Quote) => quote.source !== "simulated" },
  { id: "simulated", label: "Simulated", matches: (quote: Quote) => quote.source === "simulated" },
] as const;

export function FeedStatus({ assets }: { assets: { symbol: string; name: string }[] }) {
  const { quotes, ready, syncing, error, asOf } = useMarket(assets.map((asset) => asset.symbol));
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  const listed = assets.flatMap((asset) => (quotes[asset.symbol] ? [{ ...asset, quote: quotes[asset.symbol] }] : []));
  const summary = summarizeFeed(listed.map((item) => item.quote));
  const matches = FILTERS.find((item) => item.id === filter)!.matches;
  const rows = listed.filter((item) => matches(item.quote));
  const reasons = (Object.keys(FALLBACK_LABEL) as QuoteFallback[])
    .map((id) => ({ id, count: listed.filter((item) => item.quote.fallback === id).length }))
    .filter((reason) => reason.count);

  if (!ready || syncing) return <p className="notice" role="status">{error ? "Quotes unavailable. Retrying…" : "Loading feed status…"}</p>;

  return (
    <>
      {error && <p className="notice" role="status">Updates unavailable. Showing the last received quotes.</p>}
      <dl className="feed-summary">
        <div><dt>Observed</dt><dd>{summary.observed}<small> of {summary.total}</small></dd></div>
        <div><dt>CoinGecko</dt><dd>{summary.coingecko}</dd></div>
        <div><dt>Finnhub</dt><dd>{summary.finnhub}</dd></div>
        <div><dt>Simulated</dt><dd>{summary.simulated}</dd></div>
      </dl>
      <div className="feed-share" aria-hidden="true">
        {(["coingecko", "finnhub", "simulated"] as const).map((source) => summary[source] > 0 && <i key={source} data-source={source} style={{ "--n": summary[source] } as CSSProperties} />)}
      </div>
      {reasons.length > 0 && (
        <div className="feed-reasons">
          <h2>Why quotes are simulated</h2>
          <ul>{reasons.map(({ id, count }) => <li key={id}><strong>{count}</strong> <span>{FALLBACK_LABEL[id]}</span></li>)}</ul>
        </div>
      )}
      <Segmented label="Filter quotes by source" options={FILTERS} value={filter} onChange={setFilter} />
      <div className="compare-scroll feed-table-scroll" role="region" aria-label="Quote status for each asset" tabIndex={0}>
        <table className="feed-table"><caption className="sr-only">Quote status for each asset</caption>
          <thead><tr><th scope="col">Asset</th><th scope="col">Source</th><th scope="col">Observed</th><th scope="col">State</th></tr></thead>
          <tbody>
            {rows.map(({ symbol, name, quote }) => {
              const freshness = describeFreshness(quote, asOf ?? quote.updatedAt);
              const observed = quote.source === "simulated" ? null : formatQuoteTime(quote.updatedAt);
              return (
                <tr key={symbol}>
                  <th scope="row"><Link href={"/asset/" + symbol} className="ticker">{symbol}</Link>{name}</th>
                  <td>{sourceLabel(quote.source)}</td>
                  <td>{observed ? <><time dateTime={observed.iso}>{formatAge((asOf ?? quote.updatedAt) - quote.updatedAt)} ago</time> <small>{observed.label}</small></> : "Not observed"}</td>
                  <td data-tone={freshness.tone}>{quote.fallback ? FALLBACK_LABEL[quote.fallback] : freshness.label}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
