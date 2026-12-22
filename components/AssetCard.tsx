import Link from "next/link";
import type { CardData } from "@/lib/card";
import { getCategory } from "@/lib/categories";
import { FACTORS, MEASURE_LABEL, type Measure } from "@/lib/explorer";
import { avgScore } from "@/lib/utils";
import { AssetMark } from "./AssetMark";
import { CompareButton } from "./CompareButton";
import { QuoteLine } from "./QuoteLine";
import { ResearchStatus } from "./ResearchStatus";
import { WatchButton } from "./WatchButton";

const CLASS_LABEL = { stock: "Stock", etf: "ETF", crypto: "Crypto" };

/** One asset as a line of the desk. `measure` is the emphasised score; `blend` replaces the average when the reader sets their own weights. */
export function AssetCard({ data, measure = "average", blend }: { data: CardData; measure?: Measure; blend?: number }) {
  const { symbol, scores, catalog } = data;
  const theme = getCategory(data.category)?.name;
  // The buttons sit beside the link, not inside it: a button nested in a link is invalid.
  return (
    <div className="asset-card-shell" data-symbol={symbol}>
      <Link href={"/asset/" + symbol} className="asset-card">
        <AssetMark symbol={symbol} />
        <div className="card-identity">
          <h3 className="card-name">{data.name}</h3>
          <p className="card-meta"><span className="ticker">{symbol}</span>{CLASS_LABEL[data.assetClass] !== theme && <span>{CLASS_LABEL[data.assetClass]}</span>}<span>{theme}</span></p>
        </div>
        <p className="card-thesis">
          {scores ? data.tagline : [data.theme, catalog?.country].filter(Boolean).join(", ")}
          {catalog && <span className="card-note">{catalog.marketCap ? `Reference cap ${catalog.marketCap}, 12 Oct 2026, unverified` : "From a theme list, not ranked by fund size"}</span>}
        </p>
        {scores ? (
          <dl className="card-scores">
            {blend === undefined
              ? <div className="card-score" data-lead={measure === "average" || undefined}><dt>{MEASURE_LABEL.average}</dt><dd>{avgScore(scores).toFixed(1)}</dd></div>
              : <div className="card-score asset-blend" data-lead><dt>{MEASURE_LABEL.blend} </dt><dd>{blend.toFixed(1)}</dd></div>}
            {FACTORS.map(({ key, label }) => <div key={key} className="card-score" data-lead={measure === key || undefined}><dt>{label}</dt><dd>{scores[key].toFixed(1)}</dd></div>)}
          </dl>
        ) : <p className="scores-pending">Scores pending research</p>}
        <div className="card-tail">
          <QuoteLine symbol={symbol} seeded={!scores} />
          <div className="card-foot">
            <ResearchStatus review={data.review} />
            {data.tier && <span className="card-tier">Tier {data.tier}</span>}
          </div>
        </div>
      </Link>
      <div className="card-actions"><CompareButton symbol={symbol} /><WatchButton symbol={symbol} /></div>
    </div>
  );
}
