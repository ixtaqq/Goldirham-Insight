import type { CSSProperties } from "react";
import Link from "next/link";
import type { CardData } from "@/lib/card";
import { inCategory } from "@/lib/explorer";
import { buildDistricts } from "@/lib/scale-model";
import type { CategorySlug } from "@/lib/types";
import { avgScore } from "@/lib/utils";
import { ScaleDistrict } from "./ScaleDistrict";
import { towerHeight, TowerFaces } from "./ScaleTower";

/** One theme's slab from the scale model, standing alone. Heights are average scores and the highest is in brass. */
export function CategoryModel({ assets, category }: { assets: CardData[]; category: CategorySlug }) {
  const district = buildDistricts(assets).find((item) => item.slug === category);
  if (!district?.towers.length) return null;
  const highest = district.towers.reduce((best, tower) => (avgScore(tower.scores) > avgScore(best.scores) ? tower : best));
  const elsewhere = assets.some((asset) => asset.scores && asset.category !== category && inCategory(asset, category));
  return (
    <figure className="category-model">
      <ScaleDistrict district={district}>
        {district.towers.map((tower) => (
          <g key={tower.symbol} transform={`translate(${tower.x} ${tower.y})`}>
            <Link
              href={"/asset/" + tower.symbol}
              className="tower tower-link"
              data-lead={tower === highest || undefined}
              style={{ ...towerHeight(avgScore(tower.scores)), "--at": tower.x / district.width / 2 } as CSSProperties}
              aria-label={`${tower.name} (${tower.symbol}): average ${avgScore(tower.scores).toFixed(1)}`}
            >
              <TowerFaces label={tower.symbol} />
            </Link>
          </g>
        ))}
      </ScaleDistrict>
      <figcaption>Height is the average score. {highest.name} stands highest at {avgScore(highest.scores).toFixed(1)}; empty plots wait for research.{elsewhere && " A scored asset with another main theme stands on that theme’s slab."}</figcaption>
    </figure>
  );
}
