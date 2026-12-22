import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ASSETS } from "@/lib/assets";
import { CATEGORIES } from "@/lib/categories";
import { toCardData } from "@/lib/card";
import { inCategory } from "@/lib/explorer";
import { AssetExplorer } from "@/components/AssetExplorer";
import { MarketPulse } from "@/components/MarketPulse";
import { ScoreTower } from "@/components/ScaleTower";

const FEATURED = ["NVDA", "CEG", "MSFT", "BTC", "GOOGL", "VST", "AVGO", "SOL", "AAPL"];
const FACTORS = [
  { title: "Upside", question: "What could go right?", body: "The return potential if the thesis plays out, and the catalysts that could get it there." },
  { title: "Safety", question: "What could go wrong?", body: "Balance-sheet strength, business-model resilience, and how the asset behaves when the market changes its mind." },
  { title: "AI exposure", question: "How deep is the connection?", body: "How structurally tied the asset is to the build-out of artificial intelligence." },
];

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function HomePage() {
  const assets = [...ASSETS].sort((a, b) => {
    const first = FEATURED.indexOf(a.symbol);
    const second = FEATURED.indexOf(b.symbol);
    return (first < 0 ? FEATURED.length : first) - (second < 0 ? FEATURED.length : second);
  }).map(toCardData);

  return (
    <>
      <AssetExplorer assets={assets} />
      <MarketPulse assets={assets} />
      <div className="container-x section">
        <section id="approach" className="reading" aria-labelledby="approach-heading">
          <div>
            <h2 id="approach-heading" className="section-title">Three questions, asked the same way of every scored asset</h2>
            <div className="reading-figure">
              <ScoreTower score={8} lead />
              <div>
                <p>A tower’s height is its score. The dotted frame marks 10, so this one stands at 8.</p>
                <p>Scores are editorial opinions, not forecasts. The average weighs all three equally, and the desk lets you set your own weights.</p>
              </div>
            </div>
          </div>
          <dl className="lens-list">{FACTORS.map((factor) => <div key={factor.title}><dt>{factor.title} <span>{factor.question}</span></dt><dd>{factor.body}</dd></div>)}</dl>
        </section>

        <section id="why" className="marks" aria-label="What the marks mean">
          <div>
            <div className="mark-sample" aria-hidden="true"><span className="quote-figure" data-source="coingecko">$100.00</span><span className="quote-source">Provider’s name</span></div>
            <h3>Observed prices print solid</h3>
            <p>Prices from CoinGecko or Finnhub carry the provider’s name, and each asset page shows when the provider observed them.</p>
          </div>
          <div>
            <div className="mark-sample" aria-hidden="true"><span className="quote-figure" data-source="simulated">$100.00</span><span className="quote-source">Simulated</span></div>
            <h3>Simulated prices are hatched</h3>
            <p>Where no feed is available, prices and charts are labelled illustrations, never market data. Simulated charts carry the word across the plot.</p>
          </div>
          <div>
            <div className="mark-sample" aria-hidden="true"><span className="research-status" data-review="unreviewed"><span>Not reviewed</span></span><span className="research-status" data-review="reviewed"><span>Reviewed</span></span></div>
            <h3>A seal means a recorded review</h3>
            <p>A thesis shows as reviewed only when a named reviewer, the review date, supporting sources and all three score rationales are recorded.</p>
          </div>
        </section>

        <section className="themes" aria-labelledby="themes-heading">
          <h3 id="themes-heading">Read one theme at a time</h3>
          <div className="theme-links">
            {CATEGORIES.map((category) => <Link key={category.slug} href={`/category/${category.slug}`} className="chip">{category.name}<span className="n">{assets.filter((asset) => inCategory(asset, category.slug)).length}<span className="sr-only"> assets</span></span></Link>)}
            <Link href="/compare" className="chip">Compare up to three assets<ArrowRight size={14} aria-hidden="true" /></Link>
          </div>
        </section>
      </div>
    </>
  );
}
