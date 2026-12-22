/* eslint-disable @next/next/no-img-element -- ImageResponse renders plain img elements, not next/image. */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ReactNode } from "react";
import { ImageResponse } from "next/og";
import { toCardData, toReviewStatus } from "@/lib/card";
import { getCategory } from "@/lib/categories";
import { FACTORS } from "@/lib/explorer";
import { isDarkMark } from "@/lib/marks";
import { buildDistricts, MODEL, POINT, TILE } from "@/lib/scale-model";
import type { Asset } from "@/lib/types";
import { avgScore } from "@/lib/utils";

export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 };

// ImageResponse cannot read the stylesheet, so these repeat the tokens in app/globals.css.
const INK = "#191c23";
const MUTED = "#555b67";
const LINE = "#c6cad1";
const PLASTER = { top: "#ffffff", left: "#dfe2e6", right: "#b9bec7" };
const BRASS = { top: "#f2cd78", left: "#d3a347", right: "#96691b" };

const font = (file: string) => readFile(join(process.cwd(), "app/fonts", file));

async function logo(symbol: string) {
  const data = await readFile(join(process.cwd(), "public/logos", symbol.toLowerCase() + ".png"), "base64");
  return "data:image/png;base64," + data;
}

function LogoMark({ symbol, src, size, radius, pad }: { symbol: string; src: string; size: number; radius: number; pad: number }) {
  return (
    <div style={{ display: "flex", flexShrink: 0, width: size, height: size, padding: pad, borderRadius: radius, border: `1px solid ${LINE}`, background: isDarkMark(symbol) ? "#14161b" : "#ffffff" }}>
      <img src={src} alt="" width={size - pad * 2} height={size - pad * 2} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
    </div>
  );
}

/** One tower's visible faces around the centre of its plot. */
function tower(x: number, y: number, score: number, colour: typeof PLASTER) {
  const { across, down } = TILE;
  const height = score * POINT;
  return [
    { fill: colour.left, d: `M${x - across} ${y}L${x} ${y + down}V${y + down - height}L${x - across} ${y - height}Z` },
    { fill: colour.right, d: `M${x + across} ${y}L${x} ${y + down}V${y + down - height}L${x + across} ${y - height}Z` },
    { fill: colour.top, d: `M${x - across} ${y - height}L${x} ${y - down - height}L${x + across} ${y - height}L${x} ${y + down - height}Z` },
  ];
}

function ScoreTower({ score, width }: { score: number | null; width: number }) {
  const { across, down } = TILE;
  const full = 10 * POINT;
  const x = 42;
  const y = full + 14;
  return (
    <svg width={width} height={(width * (full + 42)) / 84} viewBox={`0 0 84 ${full + 42}`}>
      <path fill="#cfd3d9" d={`M8 ${y}L42 ${y + 17}L76 ${y}V${y + 6}L42 ${y + 23}L8 ${y + 6}Z`} />
      <path fill="#f3f4f6" d={`M8 ${y}L42 ${y - 17}L76 ${y}L42 ${y + 17}Z`} />
      <path fill="#e4e7ea" d={`M${x - across} ${y}L${x} ${y - down}L${x + across} ${y}L${x} ${y + down}Z`} />
      <path fill="none" stroke="#a5abb5" strokeWidth="1" strokeDasharray="2 3" d={`M${x - across} ${y}V${y - full}M${x + across} ${y}V${y - full}M${x - across} ${y - full}L${x} ${y - full - down}L${x + across} ${y - full}L${x} ${y - full + down}Z`} />
      {score !== null && tower(x, y, score, BRASS).map((face) => <path key={face.fill} {...face} />)}
    </svg>
  );
}

function ScoreTowers({ asset, width, size, labelSize }: { asset: Asset; width: number; size: number; labelSize: number }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between" }}>
      {FACTORS.map(({ key, label }) => (
        <div key={key} style={{ display: "flex", flexDirection: "column", alignItems: "center", width: width + 16 }}>
          <ScoreTower score={asset.scores?.[key] ?? null} width={width} />
          <div style={{ display: "flex", alignItems: "center", height: size * 1.25, marginTop: 8, fontSize: asset.scores ? size : labelSize, fontWeight: 600, letterSpacing: -0.5 }}>{asset.scores?.[key].toFixed(1) ?? "Pending"}</div>
          <div style={{ fontSize: labelSize, color: MUTED, whiteSpace: "nowrap" }}>{label}</div>
        </div>
      ))}
    </div>
  );
}

// Previews are cached images, so they show editorial scores only and never a price that could be stale or simulated.
async function render(body: ReactNode) {
  const [regular, heading] = await Promise.all([font("mona-sans-500.ttf"), font("mona-sans-semi-expanded-600.ttf")]);
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "linear-gradient(200deg, #f5f6f7, #dde0e4 70%)", color: INK, fontFamily: "Mona Sans", fontWeight: 500 }}>{body}</div>,
    { ...SHARE_IMAGE_SIZE, fonts: [{ name: "Mona Sans", data: regular, weight: 500 }, { name: "Mona Sans", data: heading, weight: 600 }] },
  );
}

function Brand() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 26, fontWeight: 600 }}>
      <svg width="26" height="34" viewBox="0 0 40 52">{tower(20, 40, 2.1, BRASS).map((face) => <path key={face.fill} {...face} />)}</svg>
      Goldirham Insight
    </div>
  );
}

function Footnote() {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 21, color: MUTED }}>
      <span>Editorial scores for education, not advice</span>
      <span>goldirham-insight.vercel.app</span>
    </div>
  );
}

function ReviewBadge({ asset }: { asset: Asset }) {
  const review = toReviewStatus(asset.research);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 21, color: MUTED }}>
      <div style={{ width: 16, height: 16, borderRadius: 8, border: `2px ${review.status === "reviewed" ? "solid" : "dashed"} ${MUTED}` }} />
      {review.status === "reviewed" ? `Reviewed ${review.reviewedAt}` : "Not reviewed"}
    </div>
  );
}

export function renderSiteImage(assets: readonly Asset[], themeCount: number) {
  const districts = buildDistricts(assets.map(toCardData));
  const towers = districts.flatMap((district) => district.towers);
  const highest = towers.reduce((best, spot) => (avgScore(spot.scores) > avgScore(best.scores) ? spot : best));
  return render(
    <>
      <svg width="1200" height="643" viewBox={`0 0 ${MODEL.width} ${MODEL.height}`} style={{ position: "absolute", left: 0, top: 0 }}>
        {[...districts].reverse().map((district) => (
          <g key={district.slug} transform={`translate(${(district.place.left / 100) * MODEL.width} ${(district.place.top / 100) * MODEL.height})`}>
            <path fill="#cfd3d9" d={district.slabEdge} />
            <path fill="#f3f4f6" d={district.slab} />
            <path fill="#e4e7ea" d={district.plots} />
            {district.towers.flatMap((spot) => tower(spot.x, spot.y, avgScore(spot.scores), spot === highest ? BRASS : PLASTER).map((face) => <path key={spot.symbol + face.fill} {...face} />))}
          </g>
        ))}
      </svg>
      <div style={{ position: "absolute", left: 56, top: 48, width: 560, display: "flex", flexDirection: "column" }}>
        <Brand />
        <div style={{ marginTop: 30, fontSize: 58, fontWeight: 600, lineHeight: 1.04, letterSpacing: -1.8 }}>The AI build-out, built to scale</div>
      </div>
      <div style={{ position: "absolute", left: 744, top: 482, width: 400, display: "flex", flexDirection: "column", alignItems: "flex-end", fontSize: 23, lineHeight: 1.35, color: MUTED }}>
        <span style={{ color: INK, fontWeight: 600 }}>{`${assets.length} assets in ${themeCount} themes`}</span>
        <span>{`${towers.length} scored, educational only`}</span>
        <span>goldirham-insight.vercel.app</span>
      </div>
    </>,
  );
}

export async function renderAssetImage(asset: Asset) {
  const mark = await logo(asset.symbol);
  return render(
    <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "48px 56px" }}>
      <Brand />
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 18, width: 500 }}>
          <LogoMark symbol={asset.symbol} src={mark} size={92} radius={22} pad={15} />
          <div style={{ fontSize: asset.name.length > 28 ? 44 : 58, fontWeight: 600, letterSpacing: -1.6, lineHeight: 1.06 }}>{asset.name}</div>
          <div style={{ fontSize: 26, color: MUTED }}>{`${asset.symbol} in ${getCategory(asset.category)?.name ?? asset.category}`}</div>
          <ReviewBadge asset={asset} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", width: 520, padding: "30px 28px 26px", borderRadius: 22, background: "#ffffff" }}>
          <ScoreTowers asset={asset} width={134} size={38} labelSize={20} />
        </div>
      </div>
      <Footnote />
    </div>,
  );
}

export async function renderComparisonImage(assets: readonly Asset[]) {
  const logos = await Promise.all(assets.map((asset) => logo(asset.symbol)));
  return render(
    <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "40px 56px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ fontSize: 46, fontWeight: 600, letterSpacing: -1.4 }}>{assets.map((asset) => asset.symbol).join(" vs ")}</div>
        <Brand />
      </div>
      <div style={{ display: "flex", gap: 20 }}>
        {assets.map((asset, index) => (
          <div key={asset.symbol} style={{ flex: 1, display: "flex", flexDirection: "column", gap: 16, padding: 22, borderRadius: 20, background: "#ffffff" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <LogoMark symbol={asset.symbol} src={logos[index]} size={54} radius={14} pad={9} />
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: 26, fontWeight: 600 }}>{asset.symbol}</span>
                <span style={{ fontSize: 19, color: MUTED }}>{asset.name.length > 24 ? asset.name.slice(0, 23) + "…" : asset.name}</span>
              </div>
            </div>
            <ScoreTowers asset={asset} width={76} size={28} labelSize={17} />
            <ReviewBadge asset={asset} />
          </div>
        ))}
      </div>
      <Footnote />
    </div>,
  );
}
