"use client";

import { useLayoutEffect, useRef } from "react";
import type { CardData } from "@/lib/card";
import { composite, FACTORS, MEASURE_LABEL, type Measure, type Weights } from "@/lib/explorer";
import { AssetCard } from "./AssetCard";

/** Past this length most rows travel from off screen, so the list is redrawn in place. */
const MOVING_ROWS = 30;

/** Assets as aligned lines. When the order changes, every line slides to its new place together. */
export function AssetList({ assets, measure = "average", weights }: { assets: CardData[]; measure?: Measure; weights?: Weights }) {
  const list = useRef<HTMLDivElement>(null);
  const tops = useRef(new Map<string, number>());
  const order = assets.map((asset) => asset.symbol).join();

  useLayoutEffect(() => {
    const rows = [...list.current!.querySelectorAll<HTMLElement>(".asset-card-shell")];
    const previous = tops.current;
    tops.current = new Map(rows.map((row) => [row.dataset.symbol!, row.offsetTop]));
    if (!previous.size || rows.length > MOVING_ROWS || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (const row of rows) {
      const before = previous.get(row.dataset.symbol!);
      // A line caught mid-slide starts from where it is drawn, not from where it was headed.
      const drawn = new DOMMatrix(getComputedStyle(row).transform).m42;
      const from = before === undefined ? 0 : before + drawn - row.offsetTop;
      row.getAnimations().forEach((animation) => animation.cancel());
      if (before === undefined) row.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "ease-out" });
      else if (from) row.animate([{ transform: `translateY(${from}px)` }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(0.2, 0.9, 0.25, 1)" });
    }
  }, [order]);

  return (
    <div ref={list} className="asset-list">
      <div className="asset-list-head" aria-hidden="true">
        <span />
        <span>Asset</span>
        <span>Thesis</span>
        <span>
          <span data-lead={measure === "average" || measure === "blend" || undefined}>{measure === "blend" ? MEASURE_LABEL.blend : MEASURE_LABEL.average}</span>
          {FACTORS.map(({ key, label }) => <span key={key} data-lead={measure === key || undefined}>{label}</span>)}
        </span>
        <span>Price</span>
        <span>Review</span>
      </div>
      {assets.map((asset) => <AssetCard key={asset.symbol} data={asset} measure={measure} blend={weights && asset.scores ? composite(asset.scores, weights) : undefined} />)}
    </div>
  );
}
