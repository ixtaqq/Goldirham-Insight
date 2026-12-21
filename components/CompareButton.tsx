"use client";

import { Check, Plus } from "lucide-react";
import { MAX_COMPARISON_ASSETS } from "@/lib/compare-links";
import { useCompareQueue } from "@/lib/compare-queue";

export function CompareButton({ symbol }: { symbol: string }) {
  const { symbols, toggle } = useCompareQueue();
  const queued = symbols.includes(symbol);
  const full = !queued && symbols.length === MAX_COMPARISON_ASSETS;
  return (
    <button type="button" className="watch-button compare-toggle" aria-pressed={queued} aria-label={`Compare ${symbol}`} disabled={full} title={full ? `A comparison holds ${MAX_COMPARISON_ASSETS} assets. Remove one to add another.` : queued ? "Remove from comparison" : "Add to comparison"} onClick={() => toggle(symbol)}>
      {queued ? <Check size={15} aria-hidden="true" /> : <Plus size={15} aria-hidden="true" />}
      <span className="compare-toggle-label">Compare</span>
    </button>
  );
}
