import type { CardData } from "@/lib/card";
import { CATEGORIES } from "@/lib/categories";
import type { CategorySlug, Scores } from "@/lib/types";

// Isometric drawing units: one plot along a column or a row moves 24 across and 12 up or down.
const ACROSS = 24;
const DOWN = 12;
const ROWS = 9;
/** How far a slab reaches past its outer plots, in plots. */
const EDGE = 0.65;
const SLAB_THICKNESS = 12;
/** Room above a plot for a full-height tower and its ticker. */
const HEADROOM = 162;
/** Room below a slab for the theme name written along its edge. */
const FOOTROOM = 24;

/** Half the width and half the depth of a tower's square footprint. */
export const TILE = { across: 19.2, down: 9.6 };
/** Tower height per score point. Towers start at zero, so an 8 stands twice as tall as a 4. */
export const POINT = 13;

/** The assembled model; districts are placed inside it by percentage. */
export const MODEL = { width: 1240, height: 664 };
const ORIGIN = { x: 40, y: 516 };

export interface TowerSpot {
  symbol: string;
  name: string;
  scores: Scores;
  x: number;
  y: number;
  /** Position across the whole model from 0 to 1, for staggering. */
  at: number;
}

export interface District {
  slug: CategorySlug;
  name: string;
  plotCount: number;
  width: number;
  height: number;
  slab: string;
  slabEdge: string;
  plots: string;
  label: { x: number; y: number };
  /** Back to front, so nearer towers cover farther ones. */
  towers: TowerSpot[];
  /** Percentages of the assembled model. */
  place: { left: number; top: number; width: number };
}

// Chosen by eye so no tower hides another's ticker. The place on a slab carries no meaning.
const SPOTS: Record<CategorySlug, [column: number, row: number][]> = {
  "ai-utilities": [[1, 1], [4, 2], [2, 5], [5, 5], [1, 7]],
  "ai-companies": [[1, 1], [4, 3], [2, 3], [5, 4], [1, 6], [4, 7]],
  "mega-stocks": [[0, 1], [3, 1], [1, 3], [3, 5], [0, 6], [2, 8]],
  etf: [[1, 1], [4, 3], [1, 5], [4, 7]],
  crypto: [[1, 1], [4, 1], [2, 4], [5, 5], [2, 7]],
};

const at = (column: number, row: number) => ({ x: (column + row) * ACROSS, y: (row - column) * DOWN });
const round = (value: number) => Math.round(value * 100) / 100;
const average = (scores: Scores) => scores.upside + scores.safety + scores.aiExposure;

/** One slab per theme with a plot for every asset whose main theme it is, and a tower on each scored asset's plot. */
export function buildDistricts(assets: readonly CardData[]): District[] {
  let firstColumn = 0;
  return CATEGORIES.map(({ slug, name }) => {
    const members = assets.filter((asset) => asset.category === slug);
    const columns = Math.ceil(members.length / ROWS);
    const column = firstColumn;
    firstColumn += columns + 1;

    const cells = members.map((_, index): [number, number] => [Math.floor(index / ROWS), index % ROWS]);
    const chosen = SPOTS[slug].filter(([c, r]) => c * ROWS + r < members.length);
    const spots = [...chosen, ...cells.filter(([c, r]) => !chosen.some(([x, y]) => x === c && y === r))];
    const scored = members.flatMap(({ symbol, name: assetName, scores }) => (scores ? [{ symbol, name: assetName, scores }] : []))
      .sort((a, b) => average(b.scores) - average(a.scores));
    const placed = scored.map((asset, index) => ({ asset, point: at(...spots[index]) }));

    const west = at(-EDGE, -EDGE);
    const north = at(columns - 1 + EDGE, -EDGE);
    const east = at(columns - 1 + EDGE, ROWS - 1 + EDGE);
    const south = at(-EDGE, ROWS - 1 + EDGE);
    const left = west.x;
    const top = Math.min(north.y, ...placed.map(({ point }) => point.y - HEADROOM));
    const move = ({ x, y }: { x: number; y: number }) => ({ x: round(x - left), y: round(y - top) });
    const draw = (...points: { x: number; y: number }[]) => "M" + points.map(move).map(({ x, y }) => `${x} ${y}`).join("L") + "Z";
    const lower = (point: { x: number; y: number }) => ({ x: point.x, y: point.y + SLAB_THICKNESS });
    const name0 = move(at(-EDGE + 0.2, ROWS - 1 + EDGE));
    const width = round(east.x - left);
    const origin = { x: ORIGIN.x + column * ACROSS, y: ORIGIN.y - column * DOWN };

    return {
      slug,
      name,
      plotCount: members.length,
      width,
      height: round(south.y + SLAB_THICKNESS + FOOTROOM - top),
      slab: draw(west, north, east, south),
      slabEdge: draw(west, south, east, lower(east), lower(south), lower(west)),
      plots: cells.map(([c, r]) => {
        const { x, y } = at(c, r);
        return draw({ x: x - TILE.across, y }, { x, y: y - TILE.down }, { x: x + TILE.across, y }, { x, y: y + TILE.down });
      }).join(""),
      label: { x: name0.x + 4, y: name0.y + 31 },
      towers: placed.sort((a, b) => a.point.y - b.point.y).map(({ asset, point }) => ({
        ...asset,
        ...move(point),
        at: round((origin.x + point.x) / MODEL.width),
      })),
      place: {
        left: round(((origin.x + left) / MODEL.width) * 100),
        top: round(((origin.y + top) / MODEL.height) * 100),
        width: round((width / MODEL.width) * 100),
      },
    };
  });
}
