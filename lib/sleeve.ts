import { toReviewStatus, type ReviewStatus } from "@/lib/card";
import { CATEGORIES } from "@/lib/categories";
import type { Asset, CategorySlug, Scores } from "@/lib/types";

export const MIN_SLEEVE_ASSETS = 2;
export const MAX_SLEEVE_ASSETS = 10;

/** What the sandbox needs from a scored asset; the article stays out of the browser bundle. */
export interface SleeveAsset {
  symbol: string;
  name: string;
  category: CategorySlug;
  scores: Scores;
  risks: string[];
  review: ReviewStatus;
}

/** A hypothetical whole-number percentage. A sleeve being edited can hold 0 or miss 100 in total. */
export interface Holding {
  symbol: string;
  weight: number;
}

export interface SleeveView {
  holdings: Holding[];
}

/** Splits the catalog into assets the sandbox can weigh and the symbols it must leave out. */
export function sleeveCatalog(assets: readonly Asset[]) {
  const scored: SleeveAsset[] = [];
  const unscored: string[] = [];
  for (const { symbol, name, category, scores, risks, research } of assets) {
    if (scores) scored.push({ symbol, name, category, scores, risks, review: toReviewStatus(research) });
    else unscored.push(symbol);
  }
  return { scored, unscored };
}

/** Whole percentages that total 100; earlier assets take the remainder. */
export function equalSplit(symbols: readonly string[]): Holding[] {
  const base = Math.floor(100 / symbols.length);
  const remainder = 100 - base * symbols.length;
  return symbols.map((symbol, index) => ({ symbol, weight: base + (index < remainder ? 1 : 0) }));
}

function isEqualSplit(holdings: readonly Holding[]) {
  return equalSplit(holdings.map((holding) => holding.symbol)).every((holding, index) => holding.weight === holdings[index].weight);
}

export function totalWeight(holdings: readonly Holding[]) {
  return holdings.reduce((sum, holding) => sum + holding.weight, 0);
}

/** An equal split stays equal. Otherwise the new asset takes whatever is unassigned and no other weight moves. */
export function addHolding(holdings: readonly Holding[], symbol: string): Holding[] {
  if (holdings.length === MAX_SLEEVE_ASSETS || holdings.some((holding) => holding.symbol === symbol)) return [...holdings];
  if (isEqualSplit(holdings)) return equalSplit([...holdings.map((holding) => holding.symbol), symbol]);
  return [...holdings, { symbol, weight: Math.max(0, 100 - totalWeight(holdings)) }];
}

export function removeHolding(holdings: readonly Holding[], symbol: string): Holding[] {
  const rest = holdings.filter((holding) => holding.symbol !== symbol);
  return isEqualSplit(holdings) ? equalSplit(rest.map((holding) => holding.symbol)) : rest;
}

/** Reads typed text as a whole percentage from 0 to 100. */
export function parseWeight(text: string) {
  return Math.min(100, Number(text.replace(/\D/g, "")));
}

/** A sleeve of saved assets: equal weights, scored assets only, in the order they were saved. */
export function sleeveFromSaved(saved: readonly string[], scored: ReadonlySet<string>) {
  const usable = saved.filter((symbol) => scored.has(symbol));
  return {
    holdings: equalSplit(usable.slice(0, MAX_SLEEVE_ASSETS)),
    unscored: saved.filter((symbol) => !scored.has(symbol)),
    overLimit: usable.slice(MAX_SLEEVE_ASSETS),
  };
}

/**
 * Reads `symbols` and `w` from a sleeve link. Unscored assets are named in `excluded` and their weight is not
 * handed to the others; unknown, repeated or extra symbols and unusable weights set `adjusted`.
 */
export function parseSleeve(params: URLSearchParams, scored: ReadonlySet<string>, unscored: ReadonlySet<string>) {
  const symbols = params.getAll("symbols").flatMap((entry) => entry.split(",")).map((token) => token.trim().toUpperCase());
  const parts = params.get("w")?.split("-");
  const weighted = parts?.length === symbols.length && parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 100);
  let adjusted = parts !== undefined && !weighted;
  const excluded: string[] = [];
  const holdings: Holding[] = [];
  symbols.forEach((symbol, index) => {
    if (unscored.has(symbol)) {
      if (!excluded.includes(symbol)) excluded.push(symbol);
    } else if (!scored.has(symbol) || holdings.length === MAX_SLEEVE_ASSETS || holdings.some((holding) => holding.symbol === symbol)) {
      adjusted = true;
    } else {
      holdings.push({ symbol, weight: weighted ? Number(parts[index]) : 0 });
    }
  });
  const view: SleeveView = { holdings: weighted ? holdings : equalSplit(holdings.map((holding) => holding.symbol)) };
  return { view, excluded, adjusted };
}

export function sleeveHref({ holdings }: SleeveView) {
  if (!holdings.length) return "/sleeve";
  const params = new URLSearchParams();
  for (const holding of holdings) params.append("symbols", holding.symbol);
  params.set("w", holdings.map((holding) => holding.weight).join("-"));
  return `/sleeve?${params}`;
}

/** What still stops the sleeve from being scored, or null when it is complete. */
export function sleeveProblem(holdings: readonly Holding[]): string | null {
  if (holdings.length < MIN_SLEEVE_ASSETS) return "Add at least two scored assets to see the weighted scores.";
  const empty = holdings.filter((holding) => holding.weight === 0).map((holding) => holding.symbol);
  if (empty.length) return `${empty.join(", ")} ${empty.length === 1 ? "has" : "have"} no weight. Give each asset at least 1% or remove it.`;
  const total = totalWeight(holdings);
  if (total < 100) return `Weights add up to ${total}%. Assign the other ${100 - total}% to see the weighted scores.`;
  if (total > 100) return `Weights add up to ${total}%. Take off ${total - 100}% to see the weighted scores.`;
  return null;
}

// Scores have one decimal and weights are whole, so the sums stay in integers and only the last division rounds.
const tenths = (score: number) => Math.round(score * 10);

/** Weighted scores, theme shares and review count for a complete sleeve; null while `sleeveProblem` has something to say. */
export function summarizeSleeve(holdings: readonly Holding[], assets: ReadonlyMap<string, SleeveAsset>) {
  if (sleeveProblem(holdings)) return null;
  const rows = holdings.map((holding) => ({ ...assets.get(holding.symbol)!, weight: holding.weight }));
  const sum = (key: keyof Scores) => rows.reduce((total, row) => total + row.weight * tenths(row.scores[key]), 0);
  const sums = { upside: sum("upside"), safety: sum("safety"), aiExposure: sum("aiExposure") };
  const round = (value: number) => Math.round(value / 100) / 10;
  return {
    rows,
    scores: { upside: round(sums.upside), safety: round(sums.safety), aiExposure: round(sums.aiExposure) } satisfies Scores,
    composite: round((sums.upside + sums.safety + sums.aiExposure) / 3),
    // By primary theme only, so the shares add up to 100.
    themes: CATEGORIES.map(({ slug, name }) => ({ slug, name, weight: rows.reduce((total, row) => total + (row.category === slug ? row.weight : 0), 0) })),
    reviewed: rows.filter((row) => row.review.status === "reviewed").length,
    byWeight: [...rows].sort((a, b) => b.weight - a.weight),
  };
}

export type SleeveSummary = NonNullable<ReturnType<typeof summarizeSleeve>>;
