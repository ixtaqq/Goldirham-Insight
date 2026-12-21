import { useCallback, useSyncExternalStore } from "react";
import { browserStore } from "@/lib/browser-store";
import { MAX_COMPARISON_ASSETS } from "@/lib/compare-links";

const NO_SYMBOLS: string[] = [];

export function parseCompareQueue(raw: string | null): string[] {
  try {
    const value: unknown = JSON.parse(raw ?? "null");
    if (!Array.isArray(value)) return NO_SYMBOLS;
    return [...new Set(value.filter((item): item is string => typeof item === "string" && item.length > 0))].slice(0, MAX_COMPARISON_ASSETS);
  } catch {
    return NO_SYMBOLS;
  }
}

/** Removes a queued symbol, or adds one at the end while there is room. */
export function toggleCompare(queue: readonly string[], symbol: string): string[] {
  if (queue.includes(symbol)) return queue.filter((item) => item !== symbol);
  return queue.length < MAX_COMPARISON_ASSETS ? [...queue, symbol] : [...queue];
}

// Kept for this tab only: a comparison in progress is not a saved list.
const queue = browserStore("sessionStorage", "goldirham:compare", parseCompareQueue, NO_SYMBOLS);

export function useCompareQueue() {
  const symbols = useSyncExternalStore(queue.subscribe, queue.get, () => queue.empty);
  const toggle = useCallback((symbol: string) => queue.set(toggleCompare(queue.get(), symbol)), []);
  return { symbols, toggle };
}
