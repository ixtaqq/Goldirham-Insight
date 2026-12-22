import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Link from "next/link";
import { AssetMark } from "@/components/AssetMark";
import { ResearchRecord } from "@/components/ResearchRecord";
import { ScoreTower } from "@/components/ScaleTower";
import { ASSETS } from "@/lib/assets";
import { getCategory } from "@/lib/categories";
import { blendSensitivity, resolveComparison } from "@/lib/compare";
import { comparisonExportHref, comparisonHref, comparisonPreviewHref, MAX_COMPARISON_ASSETS } from "@/lib/compare-links";
import { FACTORS, MAX_WEIGHT } from "@/lib/explorer";
import { SHARE_IMAGE_SIZE } from "@/lib/share-image";

const DESCRIPTION = "Compare up to three assets by editorial scores, thesis, risks, and research review status.";

export async function generateMetadata({ searchParams }: {
  searchParams: Promise<{ symbols?: string | string[] }>;
}): Promise<Metadata> {
  const symbols = resolveComparison((await searchParams).symbols).assets.map((asset) => asset.symbol);
  if (!symbols.length) return { title: "Compare assets", description: DESCRIPTION, alternates: { canonical: "/compare" } };
  const title = symbols.join(" vs ");
  return {
    title,
    description: DESCRIPTION,
    alternates: { canonical: comparisonHref(symbols) },
    openGraph: {
      title: `${title} · Goldirham Insight`,
      description: DESCRIPTION,
      images: [{ url: comparisonPreviewHref(symbols), ...SHARE_IMAGE_SIZE, alt: `${title}: editorial scores and review status` }],
    },
  };
}

export default async function ComparePage({ searchParams }: {
  searchParams: Promise<{ symbols?: string | string[] }>;
}) {
  const { assets, adjusted } = resolveComparison((await searchParams).symbols);
  const symbols = assets.map((asset) => asset.symbol);
  const sensitivity = blendSensitivity(assets);

  return (
    <div className="container-x compare-page">
      <header className="compare-intro">
        <h1 className="display">Compare assets.</h1>
        <p>Put up to three investment theses side by side. Look beyond the scores to the evidence and risks behind each one.</p>
      </header>

      <form action="/compare" method="get" className="compare-form" key={symbols.join(",")} aria-label="Choose assets to compare">
        <div className="compare-selectors">
          {Array.from({ length: MAX_COMPARISON_ASSETS }, (_, index) => (
            <div key={index}>
              <label htmlFor={`compare-asset-${index}`}>Asset {index + 1}</label>
              <select id={`compare-asset-${index}`} name="symbols" defaultValue={symbols[index] ?? ""}>
                <option value="">Choose an asset</option>
                {ASSETS.map((asset) => <option key={asset.symbol} value={asset.symbol}>{asset.symbol} · {asset.name}</option>)}
              </select>
            </div>
          ))}
        </div>
        <div className="compare-form-actions">
          <button type="submit" className="btn btn-primary">Compare assets</button>
          {assets.length > 0 && <Link href="/compare" className="text-link">Clear comparison</Link>}
          <p>Selections are saved in the URL. Copy the address to share.</p>
        </div>
      </form>

      {adjusted && <p className="notice compare-notice" role="status">Only the first three distinct, available assets are shown. Duplicate, unknown, or extra selections were omitted.</p>}

      {assets.length === 0 ? (
        <section className="compare-empty" aria-labelledby="compare-empty-heading">
          <ScoreTower score={null} />
          <h2 id="compare-empty-heading">Start with an asset you know.</h2>
          <p>Choose two or three assets above to compare their research. You can also start a comparison from any asset page.</p>
          <Link href="/#markets" className="text-link">Explore the research library</Link>
        </section>
      ) : (
        <section aria-labelledby="comparison-heading" className="compare-results">
          <div className="compare-results-heading">
            <h2 id="comparison-heading" className="section-title">Your comparison</h2>
            <p>{assets.length} of {MAX_COMPARISON_ASSETS} assets selected</p>
          </div>
          {assets.length === 1 && <p className="compare-hint">Choose another asset above to compare it with {assets[0].symbol}.</p>}
          <p className="compare-disclosure">Scores are editorial opinions on a 0–10 scale, not forecasts or investment advice. A higher safety score does not mean an asset is risk-free. Review status applies to the research, not to market prices.{assets.some((asset) => !asset.research) && " Not reviewed means that no reviewer, review date or supporting citation is recorded, so those scores have not been verified against cited evidence."}</p>
          <div className="compare-model" style={{ "--comparison-count": assets.length } as CSSProperties}>
            {FACTORS.map(({ key, label }) => {
              const highest = Math.max(...assets.map((asset) => asset.scores?.[key] ?? 0));
              return (
                <section key={key} aria-labelledby={`compare-model-${key}`}>
                  <h3 id={`compare-model-${key}`}>{label}</h3>
                  <ul>
                    {assets.map(({ symbol, scores }) => (
                      <li key={symbol}>
                        <ScoreTower score={scores?.[key] ?? null} lead={scores?.[key] === highest} />
                        <strong data-empty={!scores || undefined}>{scores?.[key].toFixed(1) ?? "Not assessed"}</strong>
                        <span className="ticker">{symbol}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
          <p id="comparison-scroll-hint" className="compare-hint">On smaller screens, scroll the table sideways to see every asset.</p>
          <div className="compare-scroll" role="region" aria-label="Asset research comparison" aria-describedby="comparison-scroll-hint" tabIndex={0}>
            <table className="compare-table" style={{ "--comparison-count": assets.length } as CSSProperties}>
              <caption className="sr-only">Asset research comparison: {symbols.join(", ")}</caption>
              <colgroup><col className="compare-label-column" />{assets.map((asset) => <col key={asset.symbol} />)}</colgroup>
              <thead>
                <tr>
                  <th scope="col">Research factor</th>
                  {assets.map((asset) => (
                    <th scope="col" key={asset.symbol}>
                      <div className="compare-asset-heading"><AssetMark symbol={asset.symbol} /><span>{asset.symbol}</span></div>
                      <Link href={`/asset/${asset.symbol}`} className="compare-asset-name">{asset.name}</Link>
                      <p className="compare-category">{getCategory(asset.category)?.name}</p>
                      <Link href={comparisonHref(symbols.filter((symbol) => symbol !== asset.symbol))} className="compare-remove" aria-label={`Remove ${asset.symbol}`}>Remove</Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Review status</th>
                  {assets.map(({ symbol, research }) => (
                    <td key={symbol}>
                      {research ? <ResearchRecord review={research} headingId={`research-record-${symbol}`} /> : <p id={`research-record-${symbol}`} className="research-status" data-review="unreviewed"><span>Not reviewed</span></p>}
                    </td>
                  ))}
                </tr>
                {FACTORS.map(({ key, label }) => (
                  <tr key={key}>
                    <th scope="row">{label}</th>
                    {assets.map((asset) => <td key={asset.symbol}><span className="compare-score">{asset.scores?.[key].toFixed(1) ?? "Not assessed"}</span>{asset.scores && <span className="compare-score-scale"> / 10</span>}</td>)}
                  </tr>
                ))}
                <tr>
                  <th scope="row">Thesis</th>
                  {assets.map((asset) => <td key={asset.symbol}><p className="compare-theme">{asset.theme}</p><p>{asset.tagline}</p></td>)}
                </tr>
                <tr>
                  <th scope="row">Why it could work</th>
                  {assets.map((asset) => (
                    <td key={asset.symbol}>
                      {asset.whyItWins.length > 0 ? <ul>{asset.whyItWins.map((reason) => <li key={reason}>{reason}</li>)}</ul> : <p>Not assessed</p>}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">Key risks</th>
                  {assets.map((asset) => <td key={asset.symbol}><ul>{asset.risks.map((risk) => <li key={risk}>{risk}</li>)}</ul></td>)}
                </tr>
                <tr>
                  <th scope="row">Cycle stage</th>
                  {assets.map((asset) => <td key={asset.symbol}>{asset.stage}</td>)}
                </tr>
                <tr>
                  <th scope="row">Full research</th>
                  {assets.map((asset) => <td key={asset.symbol}><Link href={`/asset/${asset.symbol}`} className="text-link">Read {asset.symbol} research</Link></td>)}
                </tr>
              </tbody>
            </table>
          </div>
          <div className="compare-export">
            <a href={comparisonExportHref(symbols, "csv")} className="text-link" download>Export CSV</a>
            <a href={comparisonExportHref(symbols, "json")} className="text-link" download>Export JSON</a>
          </div>
          {sensitivity ? (
            <section className="sensitivity" aria-labelledby="sensitivity-heading">
              <h3 id="sensitivity-heading">How the order changes with the weights</h3>
              <p>Across all {sensitivity.total} whole-number weightings of the three scores from 0 to {MAX_WEIGHT}: {sensitivity.leaders.map((leader) => `${leader.symbol} leads in ${leader.wins}`).join(", ")}{sensitivity.ties ? `, and ${sensitivity.ties} tie` : ""}. Scores are editorial opinions, so this shows how much the order depends on what you value, not what will happen.</p>
              <div className="compare-scroll" role="region" aria-label="Order under simple weightings" tabIndex={0}>
                <table className="sensitivity-table"><caption className="sr-only">Order of these assets under simple weightings</caption>
                  <thead><tr><th scope="col">Weighting</th>{sensitivity.leaders.map((leader, index) => <th scope="col" key={leader.symbol}>Rank {index + 1}</th>)}</tr></thead>
                  <tbody>
                    {sensitivity.blends.map((blend) => (
                      <tr key={blend.label}>
                        <th scope="row">{blend.label}</th>
                        {blend.order.map((item) => <td key={item.symbol}><span className="ticker">{item.symbol}</span> {item.value.toFixed(1)}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : assets.length > 1 && <p className="compare-hint">The order under different weights needs at least two assets with scores.</p>}
        </section>
      )}
    </div>
  );
}
