import type { ChartRange, LinePoint } from "./types";
import { RANGE_CONFIG, round } from "./market";
import { isQuoteTimestamp } from "./quote-time";

/**
 * External live-data sources with graceful fallback.
 *  • Crypto  → CoinGecko public API (no key needed; key optional)
 *  • Stocks  → Finnhub quotes (only if FINNHUB_API_KEY is set)
 * Every function returns null on failure so callers can fall back to the
 * deterministic simulator in market.ts. A per-process TTL cache shares pending
 * requests and briefly caches failures to reduce repeated provider calls.
 */

const CG_BASE = "https://api.coingecko.com/api/v3";
const CG_KEY = process.env.COINGECKO_API_KEY;
const FINNHUB_KEY = process.env.FINNHUB_API_KEY;
const REQUEST_TIMEOUT_MS = 5000;
const WINDOW_MS = 60_000;
const MAX_PENDING = 32;
const MAX_CACHE = 128;
// The 145 Finnhub-eligible catalog stocks take five 30-request minutes to rotate. Fifteen minutes leaves
// room for single-asset pages spending part of the budget, and stays under the 30-minute age at which an
// in-session stock quote reads as older than expected.
const STOCK_RETENTION_MS = 15 * 60_000;
const MAX_RETAINED_STOCKS = 256;

type CacheEntry = { expiresAt: number; data: unknown };
const cache = new Map<string, CacheEntry>();
const pending = new Map<string, Promise<unknown>>();
type Provider = "coingecko" | "finnhub";
type AdmissionWindow = { limit: number; perSecond: number; admittedAt: number[]; reportedAt: number | null };
// Finnhub also rejects more than 30 calls a second per account, so each instance starts at most five a second
// and a cold full-catalog poll spreads its minute's budget over the next polls instead of one burst.
const admissions: Record<Provider, AdmissionWindow> = {
  coingecko: { limit: 5, perSecond: 5, admittedAt: [], reportedAt: null },
  finnhub: { limit: 30, perSecond: 5, admittedAt: [], reportedAt: null },
};

class ProviderResponseError extends Error {
  constructor(readonly reason: "http" | "invalid-response" | "rate-limit", readonly status?: number) {
    super(reason);
  }
}

function reportFailure(key: string, error: unknown, rejectedRecords?: number) {
  const reason = error instanceof ProviderResponseError ? error.reason
    : error instanceof SyntaxError ? "invalid-response"
      : error instanceof Error && ["TimeoutError", "AbortError"].includes(error.name) ? "timeout"
        : "network";
  console.warn(JSON.stringify({
    event: "market_data_fallback",
    provider: key.startsWith("fh:") ? "finnhub" : "coingecko",
    operation: key.startsWith("cgc:") ? "chart" : "quotes",
    reason,
    ...(error instanceof ProviderResponseError && error.status ? { status: error.status } : {}),
    ...(rejectedRecords ? { rejectedRecords } : {}),
  }));
}

async function cached<T>(key: string, ttlMs: number, failureTtlMs: number, fn: () => Promise<T>): Promise<T | null> {
  const now = Date.now();
  for (const [entryKey, entry] of cache) {
    if (entry.expiresAt <= now) cache.delete(entryKey);
  }
  const hit = cache.get(key);
  if (hit) {
    cache.delete(key);
    cache.set(key, hit);
    return hit.data as T | null;
  }
  const inFlight = pending.get(key);
  if (inFlight) return inFlight as Promise<T | null>;
  const provider = key.startsWith("fh:") ? "finnhub" : "coingecko";
  const window = admissions[provider];
  window.admittedAt = window.admittedAt.filter((at) => now - at < WINDOW_MS);
  const thisSecond = window.admittedAt.filter((at) => now - at < 1000).length;
  if (pending.size >= MAX_PENDING || window.admittedAt.length >= window.limit || thisSecond >= window.perSecond) {
    if (window.reportedAt === null || now - window.reportedAt >= WINDOW_MS) {
      reportFailure(key, new ProviderResponseError("rate-limit"));
      window.reportedAt = now;
    }
    return null;
  }
  window.admittedAt.push(now);
  const request = fn()
    .catch((error: unknown) => {
      reportFailure(key, error);
      return null;
    })
    .then((data) => {
      if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value!);
      cache.set(key, { expiresAt: Date.now() + (data === null ? failureTtlMs : ttlMs), data });
      return data;
    })
    .finally(() => pending.delete(key));
  pending.set(key, request);
  return request;
}

function cgHeaders(): HeadersInit | undefined {
  return CG_KEY ? { "x-cg-demo-api-key": CG_KEY } : undefined;
}

export interface CryptoQuote {
  price: number;
  changePct: number;
  marketCap?: number;
  updatedAt: number;
}

/** Batch crypto quotes via /simple/price. Returns map keyed by coingecko id. */
export async function fetchCryptoQuotes(
  ids: string[]
): Promise<Record<string, CryptoQuote> | null> {
  if (ids.length === 0) return {};
  const uniqueIds = [...new Set(ids)].sort();
  const key = `cgq:${uniqueIds.join(",")}`;
  try {
    return await cached(key, 60_000, 12_000, async () => {
      const url = `${CG_BASE}/simple/price?ids=${uniqueIds.join(
        ","
      )}&vs_currencies=usd&include_24hr_change=true&include_market_cap=true&include_last_updated_at=true`;
      const res = await fetch(url, {
        headers: cgHeaders(),
        cache: "no-store",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (!res.ok) throw new ProviderResponseError("http", res.status);
      const json = (await res.json()) as Record<
        string,
        { usd: number; usd_24h_change: number; usd_market_cap?: number; last_updated_at: number }
      >;
      if (!json || typeof json !== "object" || Array.isArray(json)) {
        throw new ProviderResponseError("invalid-response");
      }
      const out: Record<string, CryptoQuote> = {};
      let rejectedRecords = 0;
      for (const id of uniqueIds) {
        const v = json[id];
        if (
          !v || !Number.isFinite(v.usd) || round(v.usd) <= 0 ||
          !Number.isFinite(v.usd_24h_change) || v.usd_24h_change <= -100 ||
          !Number.isFinite(v.usd / (1 + v.usd_24h_change / 100)) ||
          !Number.isSafeInteger(v.last_updated_at) || !isQuoteTimestamp(v.last_updated_at * 1000)
        ) {
          rejectedRecords++;
          continue;
        }
        out[id] = {
          price: v.usd,
          changePct: v.usd_24h_change,
          marketCap: Number.isFinite(v.usd_market_cap) && v.usd_market_cap! >= 0 ? v.usd_market_cap : undefined,
          updatedAt: v.last_updated_at * 1000,
        };
      }
      if (rejectedRecords) reportFailure(key, new ProviderResponseError("invalid-response"), rejectedRecords);
      return Object.keys(out).length ? out : null;
    });
  } catch {
    return null;
  }
}

/** Crypto price history via /coins/{id}/market_chart, downsampled to range. */
export async function fetchCryptoChart(
  id: string,
  range: ChartRange
): Promise<LinePoint[] | null> {
  const { cgDays, points } = RANGE_CONFIG[range];
  const key = `cgc:${id}:${range}`;
  try {
    return await cached(key, 30_000, 30_000, async () => {
      const url = `${CG_BASE}/coins/${id}/market_chart?vs_currency=usd&days=${cgDays}`;
      const res = await fetch(url, {
        headers: cgHeaders(),
        cache: "no-store",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (!res.ok) throw new ProviderResponseError("http", res.status);
      const json = (await res.json()) as { prices: [number, number][] };
      const prices = json?.prices ?? [];
      if (
        !Array.isArray(prices) || prices.length < 2 ||
        prices.some((p, i) => !Array.isArray(p) ||
          !isQuoteTimestamp(p[0]) ||
          (i > 0 && Math.floor(p[0] / 1000) <= Math.floor(prices[i - 1][0] / 1000)) ||
          !Number.isFinite(p[1]) || round(p[1]) <= 0)
      ) throw new ProviderResponseError("invalid-response");
      // downsample evenly to ~points
      const stepN = Math.max(1, Math.floor(prices.length / points));
      const out: LinePoint[] = [];
      for (let i = 0; i < prices.length; i += stepN) {
        out.push({
          time: Math.floor(prices[i][0] / 1000),
          value: round(prices[i][1]),
        });
      }
      // always include the latest point
      const last = prices[prices.length - 1];
      if (out[out.length - 1]?.time !== Math.floor(last[0] / 1000)) {
        out.push({ time: Math.floor(last[0] / 1000), value: round(last[1]) });
      }
      return out;
    });
  } catch {
    return null;
  }
}

export interface StockQuote {
  price: number;
  change: number;
  changePct: number;
  updatedAt: number;
}

// Last successful Finnhub quote per symbol, in the order observed.
const retainedStocks = new Map<string, { quote: StockQuote; observedAt: number }>();
// Last Finnhub attempt per symbol, so repeatedly failing tickers rotate instead of starving healthy ones.
const attemptedStocks = new Map<string, number>();

function recordStockAttempt(symbol: string) {
  const now = Date.now();
  attemptedStocks.delete(symbol);
  attemptedStocks.set(symbol, now);
  if (attemptedStocks.size > MAX_RETAINED_STOCKS) {
    attemptedStocks.delete(attemptedStocks.keys().next().value!);
  }
}

function retainStock(symbol: string, quote: StockQuote) {
  const now = Date.now();
  retainedStocks.delete(symbol);
  retainedStocks.set(symbol, { quote, observedAt: now });
  for (const [oldest, entry] of retainedStocks) {
    if (retainedStocks.size <= MAX_RETAINED_STOCKS && now - entry.observedAt <= STOCK_RETENTION_MS) break;
    retainedStocks.delete(oldest);
  }
}

function retainedStock(symbol: string): StockQuote | null {
  const entry = retainedStocks.get(symbol);
  return entry && Date.now() - entry.observedAt <= STOCK_RETENTION_MS ? entry.quote : null;
}

export function hasStockFeed(): boolean {
  return Boolean(FINNHUB_KEY);
}

/**
 * Stock quotes for many symbols. Symbols never requested, then those requested longest ago, get the request
 * budget first; a symbol the budget or provider cannot refresh keeps its last observed quote for
 * STOCK_RETENTION_MS.
 */
export async function fetchStockQuotes(symbols: string[]): Promise<Record<string, StockQuote>> {
  const ordered = [...new Set(symbols)].sort(
    (a, b) => (attemptedStocks.get(a) ?? 0) - (attemptedStocks.get(b) ?? 0)
  );
  const quotes = await Promise.all(ordered.map(fetchStockQuote));
  return Object.fromEntries(ordered.flatMap((symbol, i) => (quotes[i] ? [[symbol, quotes[i]]] : [])));
}

/** Live stock quote via Finnhub — only when a key is configured. */
export async function fetchStockQuote(symbol: string): Promise<StockQuote | null> {
  if (!FINNHUB_KEY) return null;
  const key = `fh:${symbol}`;
  try {
    return await cached(key, 60_000, 10_000, async () => {
      recordStockAttempt(symbol);
      const url = `https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(symbol)}`;
      const res = await fetch(url, {
        headers: { "X-Finnhub-Token": FINNHUB_KEY },
        cache: "no-store",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (!res.ok) throw new ProviderResponseError("http", res.status);
      const j = (await res.json()) as { c: number; d: number; dp: number; t: number };
      if (
        !j || !Number.isFinite(j.c) || round(j.c) <= 0 ||
        !Number.isFinite(j.d) || !Number.isFinite(j.dp) ||
        !Number.isSafeInteger(j.t) || !isQuoteTimestamp(j.t * 1000)
      ) throw new ProviderResponseError("invalid-response");
      const quote = { price: j.c, change: j.d, changePct: round(j.dp, 2), updatedAt: j.t * 1000 };
      retainStock(symbol, quote);
      return quote;
    }) ?? retainedStock(symbol);
  } catch {
    return null;
  }
}
