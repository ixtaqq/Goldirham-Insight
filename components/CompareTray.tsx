"use client";

import { useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, X } from "lucide-react";
import { comparisonHref, MAX_COMPARISON_ASSETS } from "@/lib/compare-links";
import { useCompareQueue } from "@/lib/compare-queue";

// Sticky and last in the page, so it holds the bottom of the window while scrolling and rests below the footer at the end.
export function CompareTray() {
  const { symbols, toggle } = useCompareQueue();
  const pathname = usePathname();
  const compare = useRef<HTMLAnchorElement>(null);
  if (!symbols.length || pathname === "/compare") return null;
  return (
    <aside className="compare-tray" aria-label="Comparison tray">
      <div className="container-x compare-tray-row">
        <p className="compare-tray-count">{symbols.length} of {MAX_COMPARISON_ASSETS}<span> to compare</span></p>
        <ul className="compare-tray-list">
          {symbols.map((symbol) => (
            <li key={symbol} className="compare-pill">
              <span className="ticker">{symbol}</span>
              <button type="button" aria-label={`Remove ${symbol} from comparison`} onClick={() => {
                // The pressed button disappears, so keyboard focus moves to a control that stays.
                compare.current?.focus();
                toggle(symbol);
              }}><X size={14} aria-hidden="true" /></button>
            </li>
          ))}
        </ul>
        <Link ref={compare} href={comparisonHref(symbols)} className="btn btn-primary btn-sm">Compare ({symbols.length})<ArrowRight size={15} aria-hidden="true" /></Link>
      </div>
    </aside>
  );
}
