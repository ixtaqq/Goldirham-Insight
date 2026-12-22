import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowDown, ArrowRight } from "lucide-react";
import { ASSETS, getAsset, getRelated } from "@/lib/assets";
import { getCategory } from "@/lib/categories";
import { toCardData, toReviewStatus } from "@/lib/card";
import { comparisonHref } from "@/lib/compare-links";
import { FACTORS } from "@/lib/explorer";
import { avgScore } from "@/lib/utils";
import { LivePrice } from "@/components/LivePrice";
import { LiveChart } from "@/components/LiveChart";
import { ArticleBody } from "@/components/ArticleBody";
import { AssetList } from "@/components/AssetList";
import { AssetMark } from "@/components/AssetMark";
import { ResearchRecord } from "@/components/ResearchRecord";
import { ResearchRevisions } from "@/components/ResearchRevisions";
import { ResearchStatus } from "@/components/ResearchStatus";
import { ScoreTower } from "@/components/ScaleTower";
import { ScoreTowers } from "@/components/ScoreTowers";
import { WatchButton } from "@/components/WatchButton";

export function generateStaticParams() {
  return ASSETS.map((a) => ({ symbol: a.symbol }));
}

// Only the canonical symbols exist, so case variants such as /asset/nvda return 404 rather than rendering on
// demand. A redirect from this page is not used: Next 16.4.3 repeats its Location header when the on-demand
// render is cached, sending /asset/NVDA twice.
export const dynamicParams = false;

export async function generateMetadata(
  props: {
    params: Promise<{ symbol: string }>;
  }
): Promise<Metadata> {
  const params = await props.params;
  const asset = getAsset(params.symbol);
  if (!asset) return { title: "Not found" };
  return {
    title: `${asset.name} (${asset.symbol})`,
    description: asset.tagline,
    alternates: { canonical: `/asset/${asset.symbol}` },
  };
}

const CLASS_LABEL: Record<string, string> = {
  stock: "Stock",
  etf: "ETF",
  crypto: "Crypto",
};

export default async function AssetPage(props: { params: Promise<{ symbol: string }> }) {
  const params = await props.params;
  const asset = getAsset(params.symbol);
  if (!asset) notFound();

  const cat = getCategory(asset.category);
  const related = getRelated(asset).map(toCardData);

  return (
    <div className="asset-page container-x">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden="true">/</span>
        {cat && (
          <>
            <Link href={`/category/${cat.slug}`}>{cat.name}</Link>
            <span aria-hidden="true">/</span>
          </>
        )}
        <span className="ticker" aria-current="page">{asset.symbol}</span>
      </nav>

      <header className="asset-header">
        <div className="min-w-0">
          <div className="asset-heading">
            <AssetMark symbol={asset.symbol} className="asset-mark-large" />
            <h1 className="display">
              {asset.name}
              <span className="ticker">{asset.symbol}</span>
            </h1>
          </div>
          <p className="asset-kind">
            <span>{CLASS_LABEL[asset.assetClass]}</span>
            {asset.tierLabel && <span>{asset.tierLabel}</span>}
            {asset.catalog?.country && <span>{asset.catalog.country}</span>}
          </p>
          <p className="asset-lede">{asset.scores ? `${asset.theme}. ${asset.tagline}` : asset.tagline}</p>
          <div className="asset-links">
            <Link href={comparisonHref([asset.symbol])} className="btn btn-primary">Compare this asset</Link>
            <WatchButton symbol={asset.symbol} showLabel className="btn btn-quiet" />
          </div>
          <div className="asset-quote">
            <LivePrice symbol={asset.symbol} basePrice={asset.basePrice} />
            {asset.scores && asset.catalog && <p className="asset-note">{asset.catalog.marketCap ? `Reference market cap ${asset.catalog.marketCap} on 12 Oct 2026, from a supplied list and not independently verified.` : "From a theme list, not ranked by fund size. Fund size and fees are not assessed."}</p>}
            <a href="#price-history" className="text-link">See the price history<ArrowDown size={14} aria-hidden="true" /></a>
          </div>
        </div>

        <section className="asset-scores" aria-label="Editorial scores">
          {asset.scores
            ? <ScoreTowers scores={asset.scores} />
            : <div className="score-towers" aria-hidden="true">{FACTORS.map(({ key }) => <ScoreTower key={key} score={null} />)}</div>}
          <div className="asset-scores-foot">
            <p>{asset.scores ? <><strong>{avgScore(asset.scores).toFixed(1)}</strong> average of the three</> : "Scores pending research"}</p>
            <ResearchStatus review={toReviewStatus(asset.research)} />
            <Link href="/#approach" className="text-link">How scores work</Link>
          </div>
        </section>
      </header>

      <div className="asset-body">
        <article className="thesis">
          <h2 className="section-title">{asset.scores ? "Investment thesis" : "What is on file"}</h2>
          <ArticleBody markdown={asset.article} />
        </article>

        <aside className="asset-rail" aria-label="Research notes">
          <RailSection title="Valuation & entry">
            <p className="entry-range">{asset.entryRange}</p>
            <ul className="rail-list">{asset.valuationNotes.map((note) => <li key={note}>{note}</li>)}</ul>
          </RailSection>
          <RailSection title="Why it wins">
            {asset.whyItWins.length > 0
              ? <ul className="rail-list">{asset.whyItWins.map((reason) => <li key={reason}>{reason}</li>)}</ul>
              : <p>Not assessed — investment thesis pending research.</p>}
          </RailSection>
          <RailSection title="Key risks">
            <ul className="rail-list">{asset.risks.map((risk) => <li key={risk}>{risk}</li>)}</ul>
          </RailSection>
          <RailSection title="Stage of the cycle"><p>{asset.stage}</p></RailSection>
        </aside>
      </div>

      <section id="price-history" className="chart-section" aria-labelledby="price-history-heading">
        <h2 id="price-history-heading" className="section-title">Price history</h2>
        <div className="chart-panel"><LiveChart key={asset.symbol} symbol={asset.symbol} /></div>
      </section>

      <div className="asset-records">
        <ResearchRecord review={asset.research} />
        <ResearchRevisions revisions={asset.revisions} />
      </div>

      {related.length > 0 && (
        <section className="related" aria-labelledby="related-heading">
          <div className="section-head">
            <h2 id="related-heading" className="section-title">Related in {cat?.name}</h2>
            {cat && <Link href={`/category/${cat.slug}`} className="text-link">All {cat.name}<ArrowRight size={14} aria-hidden="true" /></Link>}
          </div>
          <AssetList assets={related} />
        </section>
      )}
    </div>
  );
}

function RailSection({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="rail-section"><h2>{title}</h2>{children}</section>;
}
