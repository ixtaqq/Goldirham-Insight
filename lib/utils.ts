import type { Quote } from "./types";

export function sourceLabel(source: Quote["source"]): string {
  if (source === "coingecko") return "CoinGecko";
  if (source === "finnhub") return "Finnhub";
  return "Simulated";
}

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

export function formatPrice(value: number, currency = "USD"): string {
  const abs = Math.abs(value);
  const maxFrac = abs >= 1 ? 2 : abs >= 0.01 ? 4 : abs === 0 ? 2 : Math.min(10, Math.max(6, -Math.floor(Math.log10(abs)) + 3));
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: maxFrac,
  }).format(value);
}

export function formatPct(value: number): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(2)}%`;
}

export function formatCompact(value: number): string {
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(value);
}

export function avgScore(s: { upside: number; safety: number; aiExposure: number }): number {
  return Math.round(((s.upside + s.safety + s.aiExposure) / 3) * 10) / 10;
}
