import type { Asset, CategorySlug } from "./types";
import { mergeCatalog } from "./catalog";
import { RESEARCH_ASSETS } from "./research-assets";

export const ASSETS: Asset[] = mergeCatalog(RESEARCH_ASSETS);

const ASSETS_BY_SYMBOL = new Map(ASSETS.map((asset) => [asset.symbol.toUpperCase(), asset]));

// ─────────────────────────────── helpers ───────────────────────────────
export function getAsset(symbol: string): Asset | undefined {
  return ASSETS_BY_SYMBOL.get(symbol.toUpperCase());
}

export function getAssetsByCategory(slug: CategorySlug): Asset[] {
  return ASSETS.filter(
    (a) => a.category === slug || (a.alsoIn && a.alsoIn.includes(slug))
  );
}

export function getRelated(asset: Asset, limit = 3): Asset[] {
  return ASSETS.filter(
    (a) => a.symbol !== asset.symbol && a.category === asset.category
  ).slice(0, limit);
}
