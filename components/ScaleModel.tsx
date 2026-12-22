"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { CardData } from "@/lib/card";
import { getCategory } from "@/lib/categories";
import { exploreAssets, MEASURE_LABEL, measureScore, rankingMeasure, type ExplorerView, type RankingId } from "@/lib/explorer";
import { buildDistricts, type TowerSpot } from "@/lib/scale-model";
import type { CategorySlug, Scores } from "@/lib/types";
import { avgScore } from "@/lib/utils";
import { useWatchlist } from "@/lib/watchlist";
import { AssetMark } from "./AssetMark";
import { CompareButton } from "./CompareButton";
import { useMarket } from "./LiveMarketProvider";
import { QuoteLine } from "./QuoteLine";
import { ResearchStatus } from "./ResearchStatus";
import { ScaleDistrict } from "./ScaleDistrict";
import { towerHeight, TowerFaces } from "./ScaleTower";
import { Segmented } from "./Segmented";

type Scored = CardData & { scores: Scores };

const HEIGHTS: { id: RankingId; label: string }[] = [
  { id: "featured", label: MEASURE_LABEL.average },
  { id: "upside", label: MEASURE_LABEL.upside },
  { id: "safety", label: MEASURE_LABEL.safety },
  { id: "ai", label: MEASURE_LABEL.aiExposure },
];
const BLEND = { id: "custom" as const, label: MEASURE_LABEL.blend };

/** The research desk drawn to scale. It shows the desk's own view: the ranking sets tower heights, and filtered-out assets sink to empty plots. */
export function ScaleModel({ assets, view, ready, onChange }: {
  assets: CardData[];
  view: ExplorerView;
  /** False until the shared link has been read, so no choice made earlier is lost. */
  ready: boolean;
  onChange: (next: Partial<ExplorerView>) => void;
}) {
  const scored = useMemo(() => assets.filter((asset): asset is Scored => asset.scores !== null), [assets]);
  const districts = useMemo(() => buildDistricts(assets), [assets]);
  const order = useMemo(() => districts.flatMap((district) => [...district.towers].sort((a, b) => a.x - b.x)).map((tower) => tower.symbol), [districts]);
  // Mounted first, so scored assets are first in line when a provider's request budget runs short.
  const { quotes } = useMarket(useMemo(() => scored.map((asset) => asset.symbol), [scored]));
  const { symbols: saved } = useWatchlist();
  const standing = useMemo(() => {
    const shown = exploreAssets(scored, view, { quotes: view.live ? quotes : undefined, saved }) as Scored[];
    return shown.sort((a, b) => measureScore(b.scores, view) - measureScore(a.scores, view) || avgScore(b.scores) - avgScore(a.scores));
  }, [scored, view, quotes, saved]);

  // A new view answers its own question, so it starts on the tallest tower rather than the last one looked at.
  const [picked, setPicked] = useState<{ view: ExplorerView; symbol: string } | null>(null);
  const selected = standing.find((asset) => picked?.view === view && asset.symbol === picked.symbol) ?? standing[0];
  const pick = (symbol: string) => setPicked({ view, symbol });
  const press = useRef({ touch: false, selected: "" });
  const city = useRef<HTMLDivElement>(null);
  const leadSymbol = selected?.symbol;

  // On a phone the themes sit side by side in a scroller, so the selected tower's theme is brought into it.
  useEffect(() => {
    const scroller = city.current!;
    const district = leadSymbol && scroller.querySelector(`[data-symbol="${leadSymbol}"]`)?.closest(".district");
    if (!district || scroller.scrollWidth <= scroller.clientWidth) return;
    const edge = parseFloat(getComputedStyle(scroller).paddingLeft);
    scroller.scrollTo({ left: scroller.scrollLeft + district.getBoundingClientRect().left - scroller.getBoundingClientRect().left - edge });
  }, [leadSymbol]);

  function move(event: KeyboardEvent<HTMLDivElement>) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step || !selected || !(event.target as Element).closest(".tower-link")) return;
    event.preventDefault();
    const visible = order.filter((symbol) => standing.some((asset) => asset.symbol === symbol));
    const next = visible[(visible.indexOf(selected.symbol) + step + visible.length) % visible.length];
    city.current?.querySelector<SVGAElement>(`[data-symbol="${next}"]`)?.focus();
  }

  return (
    <section id="top" className="stage container-x" aria-labelledby="stage-heading">
      <div className="stage-intro">
        <h1 id="stage-heading" className="display">The AI build&#8209;out, built to scale</h1>
        <p className="stage-lede">{scored.length} assets are scored, so they stand. The other {assets.length - scored.length} are empty plots, waiting for research. Height is the score.</p>
        <Segmented label="Tower height" options={view.ranking === "custom" ? [...HEIGHTS, BLEND] : HEIGHTS} value={view.ranking} disabled={!ready} onChange={(ranking) => onChange({ ranking })} />
      </div>

      <div ref={city} className="city" role="group" aria-label={`Scale model of ${scored.length} scored assets`} onKeyDown={move}>
        {districts.map((district, index) => (
          <div key={district.slug} className="district" style={{ "--left": `${district.place.left}%`, "--top": `${district.place.top}%`, "--width": `${district.place.width}%`, zIndex: districts.length - index } as CSSProperties}>
            <ScaleDistrict district={district} label={<DistrictLabel slug={district.slug} name={district.name} at={district.label} pressed={view.category === district.slug} onToggle={() => onChange({ category: view.category === district.slug ? "all" : district.slug })} />}>
              {district.towers.map((tower) => (
                <TowerLink
                  key={tower.symbol}
                  tower={tower}
                  height={measureScore(tower.scores, view)}
                  sunk={!standing.some((asset) => asset.symbol === tower.symbol)}
                  selected={selected?.symbol === tower.symbol}
                  onSelect={() => pick(tower.symbol)}
                  onPress={(touch) => { press.current = { touch, selected: selected?.symbol ?? "" }; }}
                  // Touch has no hover, so the first tap shows an asset and the second opens it.
                  firstTap={() => press.current.touch && press.current.selected !== tower.symbol}
                />
              ))}
            </ScaleDistrict>
          </div>
        ))}
      </div>

      <SelectedAsset asset={selected} view={view} rank={selected ? 1 + standing.filter((asset) => measureScore(asset.scores, view) - measureScore(selected.scores, view) > 1e-9).length : 0} of={standing.length} />
    </section>
  );
}

function TowerLink({ tower, height, sunk, selected, onSelect, onPress, firstTap }: {
  tower: TowerSpot;
  height: number;
  sunk: boolean;
  selected: boolean;
  onSelect: () => void;
  onPress: (touch: boolean) => void;
  firstTap: () => boolean;
}) {
  const { scores } = tower;
  return (
    <g transform={`translate(${tower.x} ${tower.y})`}>
      <Link
        href={"/asset/" + tower.symbol}
        prefetch={false}
        className="tower tower-link"
        data-symbol={tower.symbol}
        data-lead={selected || undefined}
        data-sunk={sunk || undefined}
        style={{ ...towerHeight(sunk ? 0 : height), "--at": tower.at } as CSSProperties}
        tabIndex={selected ? 0 : -1}
        aria-hidden={sunk || undefined}
        aria-label={`${tower.name} (${tower.symbol}): average ${avgScore(scores).toFixed(1)}, upside ${scores.upside.toFixed(1)}, safety ${scores.safety.toFixed(1)}, AI exposure ${scores.aiExposure.toFixed(1)}`}
        onPointerEnter={(event) => { if (event.pointerType === "mouse") onSelect(); }}
        onPointerDown={(event) => onPress(event.pointerType === "touch")}
        onFocus={onSelect}
        onClick={(event) => {
          if (!firstTap()) return;
          event.preventDefault();
          onSelect();
        }}
      >
        <TowerFaces label={tower.symbol} />
      </Link>
    </g>
  );
}

function DistrictLabel({ slug, name, at, pressed, onToggle }: { slug: CategorySlug; name: string; at: { x: number; y: number }; pressed: boolean; onToggle: () => void }) {
  return (
    <g className="district-label" role="button" tabIndex={0} aria-pressed={pressed} aria-label={`Show only ${name}`} data-theme={slug} onClick={onToggle} onKeyDown={(event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      onToggle();
    }}>
      <text transform={`matrix(0.894 -0.447 0 1 ${at.x} ${at.y})`}>{name}</text>
    </g>
  );
}

function SelectedAsset({ asset, view, rank, of }: { asset?: Scored; view: ExplorerView; rank: number; of: number }) {
  if (!asset) return <aside className="stage-card" aria-label="Selected asset"><p className="stage-card-empty">No scored asset matches this view, so every plot is empty. The desk below lists what does.</p></aside>;
  const measure = MEASURE_LABEL[rankingMeasure(view.ranking)];
  return (
    <aside className="stage-card" aria-label="Selected asset">
      <h2 className="stage-card-name"><AssetMark symbol={asset.symbol} />{asset.name}</h2>
      <p className="stage-card-line">{asset.tagline}</p>
      <dl className="stage-scores">
        <div><dt>Upside</dt><dd><Count value={asset.scores.upside} /></dd></div>
        <div><dt>Safety</dt><dd><Count value={asset.scores.safety} /></dd></div>
        <div><dt>AI exposure</dt><dd><Count value={asset.scores.aiExposure} /></dd></div>
      </dl>
      <p className="stage-card-meta">{getCategory(asset.category)?.name}. {measure} {rank === 1 ? "is the highest" : `ranks ${rank}`} of the {of} standing.</p>
      <div className="stage-card-quote"><QuoteLine symbol={asset.symbol} /><ResearchStatus review={asset.review} /></div>
      <div className="stage-card-actions">
        <Link href={"/asset/" + asset.symbol} className="btn btn-primary">Read the thesis<ArrowRight size={16} aria-hidden="true" /></Link>
        <CompareButton symbol={asset.symbol} showLabel />
      </div>
    </aside>
  );
}

/** A score that rolls to its next value in step with the towers. */
function Count({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const current = useRef(value);
  useEffect(() => {
    const from = current.current;
    if (from === value) return;
    const duration = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 450;
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const progress = duration ? Math.min(1, (now - start) / duration) : 1;
      current.current = from + (value - from) * (1 - (1 - progress) ** 4);
      setShown(current.current);
      if (progress < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return shown.toFixed(1);
}
