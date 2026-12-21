"use client";

import { Suspense, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Bookmark, Download, X } from "lucide-react";
import { getCategory } from "@/lib/categories";
import { download } from "@/lib/download";
import { sleeveRows, toCsv, toJson } from "@/lib/export";
import { useLinkedView } from "@/lib/linked-view";
import { addHolding, equalSplit, MAX_SLEEVE_ASSETS, parseSleeve, parseWeight, removeHolding, sleeveFromSaved, sleeveHref, sleeveProblem, summarizeSleeve, totalWeight, type Holding, type SleeveAsset, type SleeveSummary } from "@/lib/sleeve";
import { useWatchlist } from "@/lib/watchlist";
import { AssetMark } from "./AssetMark";
import { ScoreBars } from "./ScoreBars";

interface Props {
  assets: SleeveAsset[];
  unscored: string[];
}

// The page is prerendered with an empty sleeve; its controls stay disabled until the link has been read in the browser.
export function SleeveSandbox(props: Props) {
  return <Suspense fallback={<fieldset className="desk-pending" disabled><Workspace {...props} holdings={[]} /></fieldset>}><LinkedSleeve {...props} /></Suspense>;
}

function LinkedSleeve({ assets, unscored }: Props) {
  const params = useSearchParams();
  const { view: linked, excluded, adjusted } = useMemo(
    () => parseSleeve(params, new Set(assets.map((asset) => asset.symbol)), new Set(unscored)),
    [params, assets, unscored],
  );
  const { view, settled, draft, change } = useLinkedView(linked, sleeveHref);
  return (
    <Workspace
      assets={assets}
      unscored={unscored}
      holdings={view.holdings}
      excluded={settled ? excluded : []}
      adjusted={settled && adjusted}
      onDraft={(holdings) => draft({ holdings })}
      onChange={(holdings) => change({ holdings })}
    />
  );
}

function leftOut(symbols: readonly string[]) {
  return `${symbols.join(", ")} ${symbols.length === 1 ? "has" : "have"} no editorial scores, so ${symbols.length === 1 ? "it is" : "they are"} left out of the sleeve.`;
}

function Workspace({ assets, unscored, holdings, excluded = [], adjusted = false, onDraft = () => {}, onChange = () => {} }: Props & {
  holdings: Holding[];
  excluded?: string[];
  adjusted?: boolean;
  onDraft?: (holdings: Holding[]) => void;
  onChange?: (holdings: Holding[]) => void;
}) {
  const bySymbol = useMemo(() => new Map(assets.map((asset) => [asset.symbol, asset])), [assets]);
  const { symbols: saved } = useWatchlist();
  const [choice, setChoice] = useState("");
  const [message, setMessage] = useState("");
  const picker = useRef<HTMLSelectElement>(null);
  const available = assets.filter((asset) => !holdings.some((holding) => holding.symbol === asset.symbol));
  const full = holdings.length === MAX_SLEEVE_ASSETS;
  const summary = summarizeSleeve(holdings, bySymbol);

  const change = (next: Holding[]) => {
    setMessage("");
    onChange(next);
  };
  const loadSaved = () => {
    const result = sleeveFromSaved(saved, new Set(bySymbol.keys()));
    if (result.holdings.length) onChange(result.holdings);
    setMessage([
      !saved.length ? "Nothing is saved in this browser yet. Use the bookmark on any research card." : `Loaded ${result.holdings.length} of ${saved.length} saved ${saved.length === 1 ? "asset" : "assets"}${result.holdings.length ? " with equal weights" : ""}.`,
      result.unscored.length ? leftOut(result.unscored) : "",
      result.overLimit.length ? `A sleeve holds ${MAX_SLEEVE_ASSETS} assets, so ${result.overLimit.join(", ")} did not fit.` : "",
    ].filter(Boolean).join(" "));
  };

  return (
    <>
      <section className="compare-form" aria-labelledby="sleeve-heading">
        <h2 id="sleeve-heading" className="sleeve-heading">Your hypothetical sleeve</h2>
        <form className="sleeve-add" onSubmit={(event) => {
          event.preventDefault();
          if (!choice) return;
          change(addHolding(holdings, choice));
          setChoice("");
        }}>
          <div className="compare-selectors">
            <div>
              <label htmlFor="sleeve-asset">Add a scored asset</label>
              <select id="sleeve-asset" ref={picker} value={choice} disabled={full} onChange={(event) => setChoice(event.target.value)}>
                <option value="">{full ? `A sleeve holds ${MAX_SLEEVE_ASSETS} assets` : "Choose an asset"}</option>
                {available.map((asset) => <option key={asset.symbol} value={asset.symbol}>{asset.symbol} · {asset.name}</option>)}
              </select>
            </div>
          </div>
          <button type="submit" className="btn btn-primary" disabled={full}>Add asset</button>
          <button type="button" className="btn btn-quiet" onClick={loadSaved}><Bookmark size={15} aria-hidden="true" />Load saved assets</button>
        </form>
        <p className="compare-hint">The {unscored.length} catalog assets without editorial scores cannot be weighed, so they are not listed.</p>
        <p className="sleeve-message" aria-live="polite">{message}</p>

        {(excluded.length > 0 || adjusted) && (
          <div className="notice" role="status">
            {excluded.length > 0 && <p>{leftOut(excluded)}{excluded.length === 1 ? " Its" : " Their"} weight was not given to the other assets.</p>}
            {adjusted && <p>Some assets or weights in this link could not be used, so they were left out or set to equal weights.</p>}
          </div>
        )}

        {holdings.length > 0 && (
          <>
            <ul className="sleeve-list" aria-label="Assets in this sleeve">
              {holdings.map(({ symbol, weight }) => {
                const asset = bySymbol.get(symbol)!;
                const id = "sleeve-weight-" + symbol;
                return (
                  <li key={symbol} className="sleeve-row">
                    <AssetMark symbol={symbol} />
                    <div className="sleeve-asset"><Link href={`/asset/${symbol}`}>{asset.name}</Link><p><span className="ticker">{symbol}</span> · {getCategory(asset.category)?.name}</p></div>
                    <div className="sleeve-weight">
                      <label htmlFor={id} className="sr-only">{symbol} weight in percent</label>
                      <input id={id} className="input" type="text" inputMode="numeric" autoComplete="off" maxLength={3} placeholder="0" value={weight || ""} onChange={(event) => onDraft(holdings.map((holding) => holding.symbol === symbol ? { symbol, weight: parseWeight(event.target.value) } : holding))} />
                      <span aria-hidden="true">%</span>
                    </div>
                    <button type="button" className="sleeve-remove" aria-label={`Remove ${symbol}`} onClick={() => {
                      // The pressed button disappears, so keyboard focus moves to a control that stays.
                      picker.current?.focus();
                      change(removeHolding(holdings, symbol));
                    }}><X size={16} aria-hidden="true" /></button>
                  </li>
                );
              })}
            </ul>
            <div className="sleeve-total">
              <p role="status"><strong>Total {totalWeight(holdings)}%</strong> {sleeveProblem(holdings) ?? "The weighted scores are below."}</p>
              <div className="desk-export">
                <button type="button" className="btn btn-quiet btn-sm" onClick={() => change(equalSplit(holdings.map((holding) => holding.symbol)))}>Split equally</button>
                <button type="button" className="btn btn-quiet btn-sm" onClick={() => {
                  picker.current?.focus();
                  change([]);
                }}>Clear sleeve</button>
              </div>
            </div>
          </>
        )}
        <p className="compare-hint">The sleeve is saved in the URL. Copy the address to share it.</p>
      </section>
      {summary ? <Results summary={summary} /> : !holdings.length && (
        <section className="compare-empty" aria-labelledby="sleeve-empty-heading">
          <h2 id="sleeve-empty-heading">Start with two scored assets.</h2>
          <p>Add them above, or load the scored assets you have saved in this browser. New assets share the weight equally until you change it.</p>
          <Link href="/?scored=1#markets" className="text-link">See the scored assets</Link>
        </section>
      )}
    </>
  );
}

function Results({ summary }: { summary: SleeveSummary }) {
  const { rows, scores, composite, themes, reviewed, byWeight } = summary;
  const largestThemeWeight = Math.max(...themes.map((theme) => theme.weight));
  const largestThemes = themes.filter((theme) => theme.weight === largestThemeWeight);
  const lowestSafety = Math.min(...rows.map((row) => row.scores.safety));
  const leastSafe = rows.filter((row) => row.scores.safety === lowestSafety);
  return (
    <section className="compare-results" aria-labelledby="sleeve-results-heading">
      <div className="compare-results-heading">
        <h2 id="sleeve-results-heading">What it adds up to</h2>
        <p>{rows.length} assets · 100%</p>
      </div>
      <div className="sleeve-results">
        <section className="sleeve-panel" aria-labelledby="sleeve-scores-heading">
          <h3 id="sleeve-scores-heading">Weighted scores</h3>
          <p className="score-total"><span className="score-big">{composite.toFixed(1)}</span><span className="score-of">/ 10 composite</span></p>
          <ScoreBars scores={scores} variant="triad" size="lg" />
          <p className="research-status sleeve-reviewed" data-review={reviewed === rows.length ? "reviewed" : "unreviewed"}><span>{reviewed} of {rows.length} assets reviewed</span></p>
          <p className="compare-hint">Each score is the average of the assets&apos; editorial scores, weighted by your percentages. The composite is the plain average of the three.</p>
        </section>
        <section className="sleeve-panel" aria-labelledby="sleeve-themes-heading">
          <h3 id="sleeve-themes-heading">Theme concentration</h3>
          <dl className="sleeve-themes">
            {themes.map((theme) => (
              <div key={theme.slug} data-denom={theme.slug} data-empty={theme.weight === 0 || undefined}>
                <dt>{theme.name}</dt>
                <dd><span className="score-bar" aria-hidden="true"><i style={{ "--v": theme.weight / 100 } as CSSProperties} /></span><span>{theme.weight}%</span></dd>
              </div>
            ))}
          </dl>
          <p className="compare-hint">Each asset counts under its main theme only.</p>
        </section>
      </div>
      <section className="sleeve-risks" aria-labelledby="sleeve-risks-heading">
        <h3 id="sleeve-risks-heading">Combined risks</h3>
        <dl className="sleeve-facts">
          <div><dt>Largest position</dt><dd>{byWeight.filter((row) => row.weight === byWeight[0].weight).map((row) => row.symbol).join(", ")} at {byWeight[0].weight}%</dd></div>
          <div><dt>Largest theme</dt><dd>{largestThemes.map((theme) => theme.name).join(", ")} at {largestThemeWeight}%</dd></div>
          <div><dt>Lowest safety score</dt><dd>{leastSafe.map((row) => row.symbol).join(", ")} at {lowestSafety.toFixed(1)} / 10</dd></div>
        </dl>
        <p className="compare-disclosure">These are the risks written in each asset&apos;s research, largest weight first. The list does not estimate how likely they are or whether they would happen together.</p>
        <ul className="sleeve-risk-list">
          {byWeight.map((row) => (
            <li key={row.symbol}>
              <h4><span className="ticker">{row.symbol}</span> {row.weight}%</h4>
              <ul>{row.risks.map((risk) => <li key={risk}>{risk}</li>)}</ul>
            </li>
          ))}
        </ul>
      </section>
      <div className="desk-export sleeve-export">
        <button type="button" className="btn btn-quiet btn-sm" onClick={() => download("goldirham-hypothetical-sleeve.csv", "text/csv", toCsv(sleeveRows(summary)))}><Download size={14} aria-hidden="true" />Export CSV</button>
        <button type="button" className="btn btn-quiet btn-sm" onClick={() => download("goldirham-hypothetical-sleeve.json", "application/json", toJson(sleeveRows(summary)))}><Download size={14} aria-hidden="true" />Export JSON</button>
      </div>
    </section>
  );
}
