import type { CSSProperties } from "react";
import { POINT, TILE } from "@/lib/scale-model";

const { across, down } = TILE;
const FOOTPRINT = `M${-across} 0L0 ${-down}L${across} 0L0 ${down}Z`;
const FULL_HEIGHT = 10 * POINT;

export const towerHeight = (score: number) => ({ "--h": score * POINT }) as CSSProperties;

/** The faces of one tower. Its height is the inherited `--h`, so a parent can animate it. */
export function TowerFaces({ label }: { label?: string }) {
  return (
    <>
      <g transform={`matrix(${across},${-down},${across},${down},0,0)`}><rect className="tower-cast" y="-0.5" width="1" height="1" /></g>
      <g transform={`matrix(${across},${down},0,1,${-across},0)`}><rect className="tower-left" y="-1" width="1" height="1" /></g>
      <g transform={`matrix(${across},${-down},0,1,0,${down})`}><rect className="tower-right" y="-1" width="1" height="1" /></g>
      <g className="tower-top"><path d={FOOTPRINT} />{label && <text y={-down - 7}>{label}</text>}</g>
    </>
  );
}

/** One score as a tower on its own plot, inside a frame that marks 10. An unscored plot stays empty. The number belongs in the text beside it. */
export function ScoreTower({ score, lead = false }: { score: number | null; lead?: boolean }) {
  return (
    <svg className="score-tower" viewBox={`0 0 84 ${FULL_HEIGHT + 42}`} aria-hidden="true">
      <g transform={`translate(42 ${FULL_HEIGHT + 14})`}>
        <path className="slab-edge" d="M-34 0L0 17L34 0V6L0 23L-34 6Z" />
        <path className="slab" d="M-34 0L0 -17L34 0L0 17Z" />
        <path className="plots" d={FOOTPRINT} />
        <path className="tower-frame" d={`M${-across} 0V${-FULL_HEIGHT}M${across} 0V${-FULL_HEIGHT}M0 ${-down}V${-FULL_HEIGHT - down}M${-across} ${-FULL_HEIGHT}L0 ${-FULL_HEIGHT - down}L${across} ${-FULL_HEIGHT}L0 ${-FULL_HEIGHT + down}Z`} />
        {score !== null && <g className="tower" data-lead={lead || undefined} style={towerHeight(score)}><TowerFaces /></g>}
      </g>
    </svg>
  );
}
