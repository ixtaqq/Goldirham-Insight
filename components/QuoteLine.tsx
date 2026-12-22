"use client";

import { formatPrice, sourceLabel } from "@/lib/utils";
import { useMarket, useQuote } from "./LiveMarketProvider";
import { QuoteChange } from "./QuoteChange";

/** Price, daily move and source. `seeded` marks assets whose simulation starts from the generic $100 seed, where a move would mean nothing. */
export function QuoteLine({ symbol, seeded = false }: { symbol: string; seeded?: boolean }) {
  const quote = useQuote(symbol);
  const { error } = useMarket();
  const illustration = seeded && quote?.source === "simulated";
  return (
    <div className="quote-line">
      <span className="quote-figure" data-source={quote?.source}>{quote ? formatPrice(quote.price) : error ? "Unavailable" : "—"}</span>
      {quote && !illustration && <QuoteChange changePct={quote.changePct} />}
      <span className="quote-source">{quote ? sourceLabel(quote.source) + (illustration ? " from a $100 seed" : "") : error ? "Quote unavailable" : "Loading quote…"}{error && quote ? " · Stale" : ""}</span>
    </div>
  );
}
